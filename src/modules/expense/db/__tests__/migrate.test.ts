import type { DB, Transaction } from "@op-engineering/op-sqlite";
import { migrateExpenses } from "../migrate";
import { normalizeExpenseDates } from "../migrations/002_normalize_expense_dates";

describe("migrateExpenses", () => {
  it("running migrations that has not yet been recorded", async () => {
    // Arrange
    const execute = jest.fn().mockResolvedValue({ rows: [] });

    const txExecute = jest.fn().mockResolvedValue({ rows: [] });
    const transaction = jest.fn(
      async (callback: (tx: Transaction) => Promise<void>) => {
        await callback({ execute: txExecute } as unknown as Transaction);
      },
    );

    const mockDb = { execute, transaction } as unknown as DB;

    // Act
    await migrateExpenses(mockDb);

    // Assert
    expect(transaction).toHaveBeenCalledTimes(2);
    expect(txExecute).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO schema_migrations"),
      [1, "fix_expense_fts_triggers", expect.any(String)],
    );
    expect(txExecute).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO schema_migrations"),
      [2, "normalize_expense_dates", expect.any(String)],
    );
  });

  it("skipping recorded migrations", async () => {
    // Arrange
    const execute = jest
      .fn()
      .mockResolvedValue({ rows: [{ version: 1 }, { version: 2 }] });
    const transaction = jest.fn();

    const mockDb = { execute, transaction } as unknown as DB;

    // Act
    await migrateExpenses(mockDb);

    // Assert
    expect(transaction).not.toHaveBeenCalled();
  });
});

describe("normalizeExpenseDates", () => {
  it("rewrites only legacy offset and date-only rows to canonical UTC", async () => {
    const txExecute = jest.fn(async (sql: string) => {
      if (sql.startsWith("SELECT")) {
        return {
          rows: [
            { id: 1, date: "2026-12-02T23:30:00+07:00" },
            { id: 2, date: "2026-12-02T16:30:00.000Z" },
            { id: 3, date: "2026-12-02" },
          ],
        };
      }
      return { rows: [] };
    });

    await normalizeExpenseDates({
      execute: txExecute,
    } as unknown as Transaction);

    expect(txExecute).toHaveBeenCalledTimes(3);
    expect(txExecute).toHaveBeenCalledWith(
      "UPDATE expenses SET date = ? WHERE id = ?",
      ["2026-12-02T16:30:00.000Z", 1],
    );
    expect(txExecute).toHaveBeenCalledWith(
      "UPDATE expenses SET date = ? WHERE id = ?",
      ["2026-12-01T17:00:00.000Z", 3],
    );
  });
});
