/** @jest-environment node */

import type { DB, Transaction } from "@op-engineering/op-sqlite";
import { initExpenses } from "../../db";
import type { Expense } from "../../domain";
import { SqliteExpenseRepository } from "../expense.repository.impl";

const { spawn } = jest.requireActual("node:child_process");
const { mkdtempSync, rmSync } = jest.requireActual("node:fs");
const { tmpdir } = jest.requireActual("node:os");
const { join } = jest.requireActual("node:path");

type Command = { sql: string; params: unknown[] };

const python = `
import json, sqlite3, sys

connection = sqlite3.connect(sys.argv[1])
connection.row_factory = sqlite3.Row
for line in sys.stdin:
    request = json.loads(line)
    try:
        if request["transaction"]:
            connection.execute("BEGIN")
        rows = []
        for command in request["commands"]:
            cursor = connection.execute(command["sql"], command["params"])
            rows = [dict(row) for row in cursor.fetchall()] if cursor.description else []
        connection.commit()
        print(json.dumps({"rows": rows}), flush=True)
    except Exception as error:
        connection.rollback()
        print(json.dumps({"error": str(error)}), flush=True)
connection.close()
`;

function sqliteDatabase(path: string): { db: DB; close: () => Promise<void> } {
  const worker = spawn("python3", ["-u", "-c", python, path]);
  const pending: {
    resolve: (value: { rows: Record<string, unknown>[] }) => void;
    reject: (error: Error) => void;
  }[] = [];
  let output = "";
  let workerError: Error | null = null;
  let closed = false;

  function fail(error: Error) {
    workerError ??= error;
    pending.splice(0).forEach((request) => request.reject(workerError!));
  }

  worker.stdout.on("data", (chunk: unknown) => {
    output += String(chunk);
    let end = output.indexOf("\n");
    while (end !== -1) {
      let response: { rows?: Record<string, unknown>[]; error?: string };
      try {
        response = JSON.parse(output.slice(0, end));
      } catch {
        fail(new Error("SQLite test worker returned invalid JSON"));
        return;
      }
      output = output.slice(end + 1);
      const request = pending.shift();
      if (!request) {
        fail(new Error("SQLite test worker returned an unexpected response"));
        return;
      }
      if (response.error) request.reject(new Error(response.error));
      else request.resolve({ rows: response.rows ?? [] });
      end = output.indexOf("\n");
    }
  });

  worker.on("error", fail);
  worker.stdin.on("error", fail);
  worker.on("close", (code: number | null) => {
    closed = true;
    fail(new Error(`SQLite test worker exited (code ${code})`));
  });

  function run(commands: Command[], transaction = false) {
    return new Promise<{ rows: Record<string, unknown>[] }>((resolve, reject) => {
      if (workerError) {
        reject(workerError);
        return;
      }
      pending.push({ resolve, reject });
      worker.stdin.write(
        JSON.stringify({ commands, transaction }) + "\n",
        (error: Error | null) => {
          if (error) fail(error);
        },
      );
    });
  }

  const db = {
    execute: async (sql: string, params: unknown[] = []) =>
      run([{ sql, params }]),
    transaction: async (callback: (tx: Transaction) => Promise<void>) => {
      const commands: Command[] = [];
      await callback({
        execute: async (sql: string, params: unknown[] = []) => {
          commands.push({ sql, params });
          return { rows: [] };
        },
      } as unknown as Transaction);
      await run(commands, true);
    },
  } as DB;

  return {
    db,
    close: () => {
      if (closed) return Promise.resolve();
      return new Promise<void>((resolve) => {
        worker.once("close", () => resolve());
        worker.stdin.end();
      });
    },
  };
}

const old: Expense = {
  id: 4,
  date: "2026-01-01",
  type: "expense",
  name: "Lama",
  amount: 1000,
  category: "Lainnya",
  paymentMethod: "Cash",
};

const restored: Expense = {
  ...old,
  id: 8,
  date: "2026-02-02",
  name: "Baru",
};

const range = { start: "2026-01-01", end: "2026-12-31" };

describe("expense restore against SQLite", () => {
  let directory: string;
  let db: DB;
  let repository: SqliteExpenseRepository;
  let closeDatabase: () => Promise<void>;

  beforeEach(async () => {
    directory = mkdtempSync(join(tmpdir(), "moniq-expense-test-"));
    const { db: database, close } = sqliteDatabase(join(directory, "expenses.db"));
    db = database;
    closeDatabase = close;
    await initExpenses(db);
    repository = new SqliteExpenseRepository(db);
    await repository.create({
      date: old.date,
      type: old.type,
      name: old.name,
      amount: old.amount,
      category: old.category,
      paymentMethod: old.paymentMethod,
    });
  });

  afterEach(async () => {
    await closeDatabase();
    rmSync(directory, { recursive: true, force: true });
  });

  it("rolls back a failed restore, including its search index changes", async () => {
    const existing = await repository.getAll();
    await expect(
      repository.replaceAll([restored, { ...restored, name: "Duplikat" }]),
    ).rejects.toMatchObject({ code: "IMPORT_FAILED" });

    expect(await repository.getAll()).toEqual(existing);
    expect(await repository.search(range, "Lama")).toEqual(existing);
    expect(await repository.search(range, "Baru")).toEqual([]);
  });

  it("rebuilds search results and continues IDs after a successful restore", async () => {
    await repository.replaceAll([restored]);

    expect(await repository.getAll()).toEqual([restored]);
    expect(await repository.search(range, "Lama")).toEqual([]);
    expect(await repository.search(range, "Baru")).toEqual([restored]);

    await repository.create({ ...restored, name: "Berikutnya" });
    expect(await repository.getAll()).toEqual([
      restored,
      { ...restored, id: 9, name: "Berikutnya" },
    ]);
  });

  it("appends imported rows with new local IDs", async () => {
    const expense: Omit<Expense, "id"> = {
      date: restored.date,
      type: restored.type,
      name: restored.name,
      amount: restored.amount,
      category: restored.category,
      paymentMethod: restored.paymentMethod,
    };
    await repository.append([expense]);

    expect(await repository.getAll()).toEqual([
      { ...old, id: 1 },
      { ...expense, id: 2 },
    ]);
  });

  it("rolls back every appended row when a later insert fails", async () => {
    await db.execute(`
      CREATE TRIGGER reject_import BEFORE INSERT ON expenses
      WHEN NEW.name = 'Reject'
      BEGIN SELECT RAISE(ABORT, 'rejected'); END;
    `);

    const existing = await repository.getAll();
    const expense: Omit<Expense, "id"> = {
      date: restored.date,
      type: restored.type,
      name: restored.name,
      amount: restored.amount,
      category: restored.category,
      paymentMethod: restored.paymentMethod,
    };
    await expect(
      repository.append([expense, { ...expense, name: "Reject" }]),
    ).rejects.toMatchObject({ code: "IMPORT_FAILED" });

    expect(await repository.getAll()).toEqual(existing);
    expect(await repository.search(range, "Baru")).toEqual([]);
  });
});
