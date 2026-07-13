import { ToastAndroid } from "react-native";
import { db } from "@/app/db";
import dayjs from "dayjs";
import { Expense } from "../../db/types";
import { ExpenseRepository } from "../expense.repository";

jest.mock("@/app/db", () => ({
  db: {
    execute: jest.fn(),
    transaction: jest.fn(),
  },
}));

describe("ExpenseRepository", () => {
  const mockExpense: Omit<Expense, "id"> = {
    name: "Makan",
    amount: 20000,
    date: "2025-01-01",
    type: "expense",
    category: "Lainnya",
    paymentMethod: "Cash",
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(ToastAndroid, "show").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("create() executes correct insert query", async () => {
    const txExecute = jest.fn();
    (db.transaction as jest.Mock).mockImplementation(async (fn) =>
      fn({ execute: txExecute })
    );

    await ExpenseRepository.create(mockExpense);

    expect(txExecute).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO expenses"),
      ["Makan", 20000, "2025-01-01", "expense", "Lainnya", "Cash"]
    );
  });

  it("create() reports transaction failures without throwing", async () => {
    const error = new Error("database locked");
    (db.transaction as jest.Mock).mockRejectedValue(error);
    jest.spyOn(console, "error").mockImplementation(() => {});

    await expect(ExpenseRepository.create(mockExpense)).resolves.toBeUndefined();

    expect(ToastAndroid.show).toHaveBeenCalledWith(
      `Maaf ada yang keliru: ${error}`,
      ToastAndroid.LONG
    );
  });

  it("update() executes correct update query", async () => {
    const txExecute = jest.fn();
    (db.transaction as jest.Mock).mockImplementation(async (fn) =>
      fn({ execute: txExecute })
    );

    await ExpenseRepository.update({ ...mockExpense, id: 1 });

    expect(txExecute).toHaveBeenCalledWith(
      expect.stringContaining("UPDATE expenses"),
      ["Makan", 20000, "2025-01-01", 1]
    );
  });

  it("remove() executes correct delete query", async () => {
    const txExecute = jest.fn();
    (db.transaction as jest.Mock).mockImplementation(async (fn) =>
      fn({ execute: txExecute })
    );

    await ExpenseRepository.remove({ ...mockExpense, id: 1 });

    expect(txExecute).toHaveBeenCalledWith(
      expect.stringContaining("DELETE FROM expenses"),
      [1]
    );
  });

  it("getAll() calls db.execute with correct query", async () => {
    (db.execute as jest.Mock).mockResolvedValue({
      rows: [{ id: 1, ...mockExpense }],
    });

    const data = await ExpenseRepository.getAll();

    expect(db.execute).toHaveBeenCalledWith(
      expect.stringContaining("SELECT * FROM expenses")
    );
    expect(data.length).toBe(1);
    expect(data[0].id).toBe(1);
  });

  it("getAllByDate() queries the selected day boundaries", async () => {
    (db.execute as jest.Mock).mockResolvedValue({
      rows: [{ id: 1, ...mockExpense }],
    });

    const data = await ExpenseRepository.getAllByDate(
      "2025-01-01T10:00:00.000Z"
    );

    expect(db.execute).toHaveBeenCalledWith(
      expect.stringContaining("WHERE date >= ? AND date <= ?"),
      expect.any(Array)
    );
    const [, args] = (db.execute as jest.Mock).mock.calls[0];
    expect(dayjs(args[0]).format("YYYY-MM-DD")).toBe("2025-01-01");
    expect(dayjs(args[1]).format("YYYY-MM-DD")).toBe("2025-01-01");
    expect(data).toEqual([{ id: 1, ...mockExpense }]);
  });

  it("getTotalSpendingByDateRange() returns a numeric total", async () => {
    (db.execute as jest.Mock).mockResolvedValue({
      rows: [{ total: "45000" }],
    });

    await expect(
      ExpenseRepository.getTotalSpendingByDateRange({
        start: "2025-01-01",
        end: "2025-01-31",
      })
    ).resolves.toBe(45000);

    expect(db.execute).toHaveBeenCalledWith(expect.any(String), [
      "2025-01-01",
      "2025-01-31",
    ]);
  });

  it("getExpensesByDateRange() returns rows within the range", async () => {
    (db.execute as jest.Mock).mockResolvedValue({
      rows: [{ id: 1, ...mockExpense }],
    });

    const data = await ExpenseRepository.getExpensesByDateRange({
      start: "2025-01-01",
      end: "2025-01-31",
    });

    expect(db.execute).toHaveBeenCalledWith(
      expect.stringContaining("ORDER BY date DESC"),
      ["2025-01-01", "2025-01-31"]
    );
    expect(data).toEqual([{ id: 1, ...mockExpense }]);
  });

  it("toFtsQuery() tokenizes and escapes terms for prefix search", () => {
    expect(ExpenseRepository.toFtsQuery(" kopi o'clock  ")).toBe(
      "kopi* AND o''clock*"
    );
  });

  it("search() returns an empty result for blank queries", async () => {
    await expect(
      ExpenseRepository.search(
        { start: "2025-01-01", end: "2025-01-31" },
        "   "
      )
    ).resolves.toEqual([]);

    expect(db.execute).not.toHaveBeenCalled();
  });

  it("search() queries FTS within the selected date range", async () => {
    (db.execute as jest.Mock).mockResolvedValue({
      rows: [{ id: 1, ...mockExpense }],
    });

    const data = await ExpenseRepository.search(
      { start: "2025-01-01", end: "2025-01-31" },
      "makan siang"
    );

    expect(db.execute).toHaveBeenCalledWith(
      expect.stringContaining("expenses_fts MATCH ?"),
      ["makan* AND siang*", "2025-01-01", "2025-01-31"]
    );
    expect(data).toEqual([{ id: 1, ...mockExpense }]);
  });
});
