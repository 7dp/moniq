import type { DB, Transaction } from "@op-engineering/op-sqlite";
import {
  FIX_EXPENSE_FTS_TRIGGERS_NAME,
  FIX_EXPENSE_FTS_TRIGGERS_VERSION,
  fixExpenseFtsTriggers,
} from "./migrations";

type ExpenseMigration = {
  version: number;
  name: string;
  up: (tx: Transaction) => Promise<void>;
};

const migrations: ExpenseMigration[] = [
  {
    version: FIX_EXPENSE_FTS_TRIGGERS_VERSION,
    name: FIX_EXPENSE_FTS_TRIGGERS_NAME,
    up: fixExpenseFtsTriggers,
  },
];

export async function migrateExpenses(database: DB) {
  await database.execute(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  const result = await database.execute(
    `SELECT version FROM schema_migrations ORDER BY version ASC`,
  );
  const appliedVersions = new Set(
    result.rows.map((row) => Number(row.version)),
  );

  for (const migration of migrations) {
    if (appliedVersions.has(migration.version)) {
      continue;
    }

    await database.transaction(async (tx) => {
      await migration.up(tx);
      await tx.execute(
        `
          INSERT INTO schema_migrations (version, name, applied_at)
          VALUES (?, ?, ?)
        `,
        [migration.version, migration.name, new Date().toISOString()],
      );
    });
  }
}
