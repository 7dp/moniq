import { db } from "@/app/db";
import dayjs from "dayjs";
import { ToastAndroid } from "react-native";
import { Expense } from "../db";

export const ExpenseRepository = {
  async create(expense: Omit<Expense, "id">) {
    try {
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
    } catch (error) {
      console.error("error nya:", error);
      ToastAndroid.show(`Maaf ada yang keliru: ${error}`, ToastAndroid.LONG);
    }
  },

  async update(expense: Expense) {
    try {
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
    } catch (error) {
      console.error("error nya:", error);
      ToastAndroid.show(`Maaf ada yang keliru: ${error}`, ToastAndroid.LONG);
    }
  },

  async remove(expense: Expense) {
    try {
      await db.transaction(async (tx) => {
        await tx.execute(`DELETE FROM expenses WHERE id = ?`, [expense.id]);
      });
    } catch (error) {
      console.error("error nya:", error);
      ToastAndroid.show(`Maaf ada yang keliru: ${error}`, ToastAndroid.LONG);
    }
  },

  async getAll(): Promise<Expense[]> {
    const result = await db.execute(
      `SELECT * FROM expenses ORDER BY date DESC`
    );
    return result.rows as Expense[];
  },

  async getAllByDate(date: string): Promise<Expense[]> {
    const start = dayjs(date).startOf("day").toISOString();
    const end = dayjs(date).endOf("day").toISOString();

    const result = await db.execute(
      `SELECT * FROM expenses WHERE date >= ? AND date <= ? ORDER BY date DESC`,
      [start, end]
    );
    return result.rows as Expense[];
  },

  async getTotalSpendingByDateRange({
    start,
    end,
  }: {
    start: string;
    end: string;
  }): Promise<number> {
    const result = await db.execute(
      `SELECT COALESCE(SUM(amount), 0) as total 
      FROM expenses 
      WHERE date >= ? AND date <= ?
      ORDER BY date ASC
      `,
      [start, end]
    );

    return parseInt(result.rows[0]?.total?.toString() ?? "0");
  },

  async getExpensesByDateRange({
    start,
    end,
  }: {
    start: string;
    end: string;
  }): Promise<Expense[]> {
    const result = await db.execute(
      `SELECT * FROM expenses WHERE date >= ? AND date <= ? ORDER BY date DESC`,
      [start, end]
    );
    return result.rows as Expense[];
  },

  toFtsQuery(q: string) {
    return q
      .trim()
      .split(/\s+/)
      .map((w) => `${w.replace(/'/g, "''")}*`)
      .join(" AND ");
  },

  async search(
    { start, end }: { start: string; end: string },
    query: string
  ): Promise<Expense[]> {
    const q = query.trim();
    if (!q) return [];

    const ftsQuery = this.toFtsQuery(query);

    const sql = `
    SELECT e.*
    FROM expenses_fts
    JOIN expenses e ON e.id = expenses_fts.rowid
    WHERE expenses_fts MATCH '${ftsQuery}'
      AND e.date >= ?
      AND e.date <= ?
    ORDER BY bm25(expenses_fts), e.date DESC
    `;

    const result = await db.execute(sql, [start, end]);
    return result.rows as Expense[];
  },
};
