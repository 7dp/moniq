import { db } from "@/app/db";
import { initExpenses } from "../init";

jest.mock("@/app/db", () => ({
  db: {
    execute: jest.fn(),
    transaction: jest.fn(async (callback) =>
      callback({ execute: jest.requireMock("@/app/db").db.execute }),
    ),
  },
}));

describe("initExpenses", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (db.execute as jest.Mock).mockResolvedValue({ rows: [] });
  });

  it("creates the expense schema and runs pending FTS migrations", async () => {
    await initExpenses();

    expect(db.execute).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining("CREATE TABLE IF NOT EXISTS expenses")
    );
    expect(db.execute).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining("CREATE INDEX IF NOT EXISTS idx_expenses_date_desc")
    );
    expect(db.execute).toHaveBeenNthCalledWith(
      3,
      expect.stringContaining("CREATE TABLE IF NOT EXISTS app_metadata")
    );
    expect(db.execute).toHaveBeenNthCalledWith(
      4,
      expect.stringContaining("CREATE VIRTUAL TABLE IF NOT EXISTS expenses_fts")
    );
    expect(db.execute).toHaveBeenNthCalledWith(
      5,
      expect.stringContaining("CREATE TRIGGER IF NOT EXISTS expenses_ai")
    );
    expect(db.execute).toHaveBeenNthCalledWith(
      6,
      expect.stringContaining("CREATE TRIGGER IF NOT EXISTS expenses_au")
    );
    expect(db.execute).toHaveBeenNthCalledWith(
      7,
      expect.stringContaining("CREATE TRIGGER IF NOT EXISTS expenses_ad")
    );
    expect(db.execute).toHaveBeenNthCalledWith(
      8,
      expect.stringContaining("CREATE TABLE IF NOT EXISTS schema_migrations")
    );
    expect(db.execute).toHaveBeenNthCalledWith(
      9,
      expect.stringContaining("SELECT version FROM schema_migrations")
    );
    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(db.execute).toHaveBeenCalledWith(
      expect.stringContaining("DROP TRIGGER IF EXISTS expenses_au")
    );
    expect(db.execute).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO expenses_fts(expenses_fts)")
    );
  });

  it("skips applied migrations", async () => {
    (db.execute as jest.Mock).mockImplementation((sql: string) => {
      if (sql.includes("SELECT version FROM schema_migrations")) {
        return Promise.resolve({ rows: [{ version: 1 }] });
      }

      return Promise.resolve({ rows: [] });
    });

    await initExpenses();

    expect(db.transaction).not.toHaveBeenCalled();
    expect(db.execute).not.toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO expenses_fts(expenses_fts)")
    );
  });
});
