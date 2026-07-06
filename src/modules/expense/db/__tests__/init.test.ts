import { db } from "@/app/db";
import { initExpenses } from "../init";

jest.mock("@/app/db", () => ({
  db: {
    execute: jest.fn(),
  },
}));

describe("initExpenses", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (db.execute as jest.Mock).mockResolvedValue({ rows: [] });
  });

  it("creates the expense table, FTS table, triggers, and rebuilds the index", async () => {
    await initExpenses();

    expect(db.execute).toHaveBeenCalledTimes(6);
    expect(db.execute).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining("CREATE TABLE IF NOT EXISTS expenses")
    );
    expect(db.execute).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining("CREATE VIRTUAL TABLE IF NOT EXISTS expenses_fts")
    );
    expect(db.execute).toHaveBeenNthCalledWith(
      3,
      expect.stringContaining("CREATE TRIGGER IF NOT EXISTS expenses_ai")
    );
    expect(db.execute).toHaveBeenNthCalledWith(
      4,
      expect.stringContaining("CREATE TRIGGER IF NOT EXISTS expenses_au")
    );
    expect(db.execute).toHaveBeenNthCalledWith(
      5,
      expect.stringContaining("CREATE TRIGGER IF NOT EXISTS expenses_ad")
    );
    expect(db.execute).toHaveBeenNthCalledWith(
      6,
      expect.stringContaining("INSERT INTO expenses_fts(expenses_fts)")
    );
  });
});
