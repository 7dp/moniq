import { db } from "@/app/db";
import { ToastAndroid } from "react-native";
import { Expense } from "../../db/types";
import { expenseRepository } from "../expense.repository";

jest.mock("@/app/db", () => ({
  db: {
    execute: jest.fn(),
    transaction: jest.fn(),
    reactiveExecute: jest.fn(),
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
      fn({ execute: txExecute }),
    );

    await expenseRepository.create(mockExpense);

    expect(txExecute).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO expenses"),
      ["Makan", 20000, "2025-01-01", "expense", "Lainnya", "Cash"],
    );
  });

  it("create() reports transaction failures without throwing", async () => {
    const error = new Error("database locked");
    (db.transaction as jest.Mock).mockRejectedValue(error);
    jest.spyOn(console, "error").mockImplementation(() => {});

    await expect(
      expenseRepository.create(mockExpense),
    ).resolves.toBeUndefined();

    expect(ToastAndroid.show).toHaveBeenCalledWith(
      `Maaf ada yang keliru: ${error}`,
      ToastAndroid.LONG,
    );
  });

  it("update() executes correct update query", async () => {
    const txExecute = jest.fn();
    (db.transaction as jest.Mock).mockImplementation(async (fn) =>
      fn({ execute: txExecute }),
    );

    await expenseRepository.update({ ...mockExpense, id: 1 });

    expect(txExecute).toHaveBeenCalledWith(
      expect.stringContaining("UPDATE expenses"),
      ["Makan", 20000, "2025-01-01", 1],
    );
  });

  it("remove() executes correct delete query", async () => {
    const txExecute = jest.fn();
    (db.transaction as jest.Mock).mockImplementation(async (fn) =>
      fn({ execute: txExecute }),
    );

    await expenseRepository.remove({ ...mockExpense, id: 1 });

    expect(txExecute).toHaveBeenCalledWith(
      expect.stringContaining("DELETE FROM expenses"),
      [1],
    );
  });

  it("getTotalSpendingByDateRange() returns a numeric total", async () => {
    (db.execute as jest.Mock).mockResolvedValue({
      rows: [{ total: "45000" }],
    });

    await expect(
      expenseRepository.getTotalSpendingByDateRange({
        start: "2025-01-01",
        end: "2025-01-31",
      }),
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

    const data = await expenseRepository.getExpensesByDateRange({
      start: "2025-01-01",
      end: "2025-01-31",
    });

    expect(db.execute).toHaveBeenCalledWith(
      expect.stringContaining("ORDER BY date DESC"),
      ["2025-01-01", "2025-01-31"],
    );
    expect(data).toEqual([{ id: 1, ...mockExpense }]);
  });

  it("search() returns an empty result for blank queries", async () => {
    await expect(
      expenseRepository.search(
        { start: "2025-01-01", end: "2025-01-31" },
        "   ",
      ),
    ).resolves.toEqual([]);

    expect(db.execute).not.toHaveBeenCalled();
  });

  it("search() queries FTS within the selected date range", async () => {
    (db.execute as jest.Mock).mockResolvedValue({
      rows: [{ id: 1, ...mockExpense }],
    });

    const data = await expenseRepository.search(
      { start: "2025-01-01", end: "2025-01-31" },
      "kopi o'clock",
    );

    expect(db.execute).toHaveBeenCalledWith(
      expect.stringContaining("expenses_fts MATCH ?"),
      ["kopi* AND o''clock*", "2025-01-01", "2025-01-31"],
    );
    expect(data).toEqual([{ id: 1, ...mockExpense }]);
  });

  it("watchExpensesByDateRange maps SQLite rows to expenses", () => {
    // Arrange
    const unsubscribe = jest.fn();
    const callback = jest.fn();
    (db.reactiveExecute as jest.Mock).mockReturnValue(unsubscribe);

    // Act
    const result = expenseRepository.watchExpensesByDateRange(
      { start: "2025-01-01", end: "2025-01-31" },
      callback,
    );

    // Assert
    expect(result).toBe(unsubscribe);

    expect(db.reactiveExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        query: expect.stringContaining(`SELECT * FROM expenses`),
        fireOn: [{ table: "expenses" }],
        arguments: ["2025-01-01", "2025-01-31"],
      }),
    );

    const config = (db.reactiveExecute as jest.Mock).mock.calls.at(-1)?.[0];
    config.callback({ rows: [{ id: 1, ...mockExpense }] });
    expect(callback).toHaveBeenCalledWith([{ id: 1, ...mockExpense }]);
  });

  it("watchTotalSpendingByDateRange maps SQLite total to a number", () => {
    // Arrange
    const unsubscribe = jest.fn();
    const callback = jest.fn();

    (db.reactiveExecute as jest.Mock).mockReturnValue(unsubscribe);

    // Act
    const result = expenseRepository.watchTotalSpendingByDateRange(
      {
        start: "2025-01-01",
        end: "2025-01-31",
      },
      callback,
    );

    // Assert
    expect(result).toBe(unsubscribe);

    const config = (db.reactiveExecute as jest.Mock).mock.calls.at(-1)?.[0];

    config.callback({
      rows: [{ total: "45000" }],
    });

    expect(callback).toHaveBeenCalledWith(45000);
  });

  it("watchTotalSpendingByDateRange emits zero when SQLite returns no rows", () => {
    // Arrange
    const unsubscribe = jest.fn();
    const callback = jest.fn();

    (db.reactiveExecute as jest.Mock).mockReturnValue(unsubscribe);

    // Act
    const result = expenseRepository.watchTotalSpendingByDateRange(
      {
        start: "2025-01-01",
        end: "2025-01-31",
      },
      callback,
    );

    // Assert
    expect(result).toBe(unsubscribe);

    const config = (db.reactiveExecute as jest.Mock).mock.calls.at(-1)?.[0];

    config.callback({ rows: [] });

    expect(callback).toHaveBeenCalledWith(0);
  });
});
