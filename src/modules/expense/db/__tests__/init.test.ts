import type { DB } from "@op-engineering/op-sqlite";
import { initExpenses } from "../init";
import { migrateExpenses } from "../migrate";

jest.mock("../migrate", () => ({
  migrateExpenses: jest.fn(),
}));

describe("initExpenses", () => {
  beforeEach(() => jest.clearAllMocks());

  it("creates the expenses table, date index, metadata table, and FTS table using the injected database", async () => {
    // Arrange
    const mockDb = {
      execute: jest.fn(),
    } as unknown as DB;

    // Act
    await initExpenses(mockDb);

    // Assert
    expect(mockDb.execute).toHaveBeenCalledWith(
      expect.stringContaining("CREATE TABLE IF NOT EXISTS expenses"),
    );

    expect(mockDb.execute).toHaveBeenCalledWith(
      expect.stringContaining(
        "CREATE INDEX IF NOT EXISTS idx_expenses_date_desc",
      ),
    );

    expect(mockDb.execute).toHaveBeenCalledWith(
      expect.stringContaining("CREATE TABLE IF NOT EXISTS app_metadata"),
    );

    expect(mockDb.execute).toHaveBeenCalledWith(
      expect.stringContaining(
        "CREATE VIRTUAL TABLE IF NOT EXISTS expenses_fts",
      ),
    );
  });

  it("creates insert, update, and delete triggers for the FTS index", async () => {
    // Arrange
    const mockDb = {
      execute: jest.fn(),
    } as unknown as DB;

    // Act
    await initExpenses(mockDb);

    // Assert
    expect(mockDb.execute).toHaveBeenCalledWith(
      expect.stringContaining("CREATE TRIGGER IF NOT EXISTS expenses_ai"),
    );

    expect(mockDb.execute).toHaveBeenCalledWith(
      expect.stringContaining("CREATE TRIGGER IF NOT EXISTS expenses_au"),
    );

    expect(mockDb.execute).toHaveBeenCalledWith(
      expect.stringContaining("CREATE TRIGGER IF NOT EXISTS expenses_ad"),
    );
  });

  it("calls migrateExpenses with the injected database after creating the base schema", async () => {
    // Arrange
    const mockDb = {
      execute: jest.fn(),
    } as unknown as DB;

    // Act
    await initExpenses(mockDb);

    // Assert
    expect(migrateExpenses).toHaveBeenCalledWith(mockDb);

    const executeCalls = (mockDb.execute as jest.Mock).mock.invocationCallOrder;
    const migrationCalls = (migrateExpenses as jest.Mock).mock
      .invocationCallOrder;

    expect(executeCalls[executeCalls.length - 1]).toBeLessThan(
      migrationCalls[0],
    );
  });

  it("propagates initialization failures so app bootstrap can show Retry", async () => {
    // Arrange
    const error = new Error("Database unavailable");
    const mockDb = {
      execute: jest.fn().mockRejectedValue(error),
    } as unknown as DB;

    // Act + Assert
    await expect(initExpenses(mockDb)).rejects.toBe(error);
    expect(migrateExpenses).not.toHaveBeenCalled();
  });
});
