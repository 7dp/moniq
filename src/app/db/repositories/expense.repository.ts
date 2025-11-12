import { db } from "../db";
import { Expense } from "../types";

export const ExpenseRepository = {
  async create(expense: Omit<Expense, "id">) {
    await db.transaction(async (tx) => {
      await tx.execute(
        `INSERT INTO expenses (name, amount, date, type, category, payment_method) VALUES (?, ?, ?, ?, ?, ?)`,
        [
          expense.name,
          expense.amount,
          expense.date,
          expense.type,
          expense.category,
          expense.paymentMethod,
        ]
      );
    });
  },

  async update(expense: Expense) {
    await db.transaction(async (tx) => {
      await tx.execute(
        `UPDATE expenses 
          SET 
            name = ?,
            amount = ?,
            date = ?
          WHERE id = ?
        `,
        [expense.name, expense.amount, expense.date, expense.id]
      );
    });
  },

  async remove(expense: Expense) {
    await db.transaction(async (tx) => {
      await tx.execute(`DELETE FROM expenses WHERE id = ?`, [expense.id]);
    });
  },

  async getAll(): Promise<Expense[]> {
    const result = await db.execute(
      `SELECT * FROM expenses ORDER BY date DESC`
    );
    return result.rows as Expense[];
  },
};
