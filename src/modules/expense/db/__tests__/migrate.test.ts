import type { DB, Transaction } from "@op-engineering/op-sqlite";
import { migrateExpenses } from "../migrate";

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
    expect(transaction).toHaveBeenCalledTimes(1);
    expect(txExecute).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO schema_migrations"),
      [1, "fix_expense_fts_triggers", expect.any(String)],
    );
  });

  it("skipping recorded migrations", async () => {
    // Arrange
    const execute = jest.fn().mockResolvedValue({ rows: [{ version: 1 }] });
    const transaction = jest.fn();

    const mockDb = { execute, transaction } as unknown as DB;

    // Act
    await migrateExpenses(mockDb);

    // Assert
    expect(transaction).not.toHaveBeenCalled();
  });
});
