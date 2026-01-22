import { ToastAndroid } from "react-native";
import { Expense } from "../../db/types";
import { ExpenseRepository } from "../expense.repository";
import { db } from "@/app/db";

jest.mock("../db", () => ({
  db: {
    transaction: jest.fn((fn) =>
      fn({
        execute: jest.fn(),
      })
    ),
    execute: jest.fn(),
  },
}));

jest.spyOn(ToastAndroid, "show").mockImplementation(() => {});

describe("ExpenseRepository", () => {
  const mockExpense: Omit<Expense, "id"> = {
    name: "Makan",
    amount: 20000,
    date: "2025-01-01",
    type: "expense",
    category: "Lainnya",
    paymentMethod: "Cash",
  };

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
});
