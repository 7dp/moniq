import { db } from "../db";

export type Expense = {
  id: number;
  name: string;
  amount: number;
  date: string;
  type: "expense" | "income";
};

export const ExpenseRepository = {
  async create(expense: Omit<Expense, "id">) {
    await db.transaction(async (tx) => {
      await tx.execute(
        `INSERT INTO expenses (name, amount, date, type) VALUES (?, ?, ?, ?)`,
        [expense.name, expense.amount, expense.date, expense.type]
      );
    });
  },

  async getAll(): Promise<Expense[]> {
    const result = await db.execute(
      `SELECT * FROM expenses ORDER BY date DESC`
    );
    return result.rows as Expense[];
  },
};
