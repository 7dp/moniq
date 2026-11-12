import { db as database } from "@/app/db";
import { QueryResult } from "@op-engineering/op-sqlite";
import { Expense } from "../db";

export type ExpenseDateRange = {
  start: string;
  end: string;
};
export type Unsubscribe = () => void;

export interface IExpenseRepository {
  create(expense: Omit<Expense, "id">): Promise<void>;
  update(expense: Expense): Promise<void>;
  remove(expense: Expense): Promise<void>;

  getTotalSpendingByDateRange({
    start,
    end,
  }: ExpenseDateRange): Promise<number>;

  getExpensesByDateRange({ start, end }: ExpenseDateRange): Promise<Expense[]>;
  search({ start, end }: ExpenseDateRange, query: string): Promise<Expense[]>;

  watchExpensesByDateRange(
    range: ExpenseDateRange,
    onChange: (expenses: Expense[]) => void,
  ): Unsubscribe;

  watchTotalSpendingByDateRange(
    range: ExpenseDateRange,
    onChange: (total: number) => void,
  ): Unsubscribe;
}

class SqliteExpenseRepository implements IExpenseRepository {
  constructor(private readonly db: typeof database) {}

  async create(expense: Omit<Expense, "id">): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx.execute(
        `INSERT INTO expenses (name, amount, date, type, category, payment_method) VALUES (?, ?, ?, ?, ?, ?)`,
        [
          expense.name,
          expense.amount,
          expense.date,
          expense.type,
          expense.category,
          expense.paymentMethod,
        ],
      );
    });
  }

  async update(expense: Expense): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx.execute(
        `UPDATE expenses 
            SET 
              name = ?,
              amount = ?,
              date = ?
            WHERE id = ?
          `,
        [expense.name, expense.amount, expense.date, expense.id],
      );
    });
  }

  async remove(expense: Expense): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx.execute(`DELETE FROM expenses WHERE id = ?`, [expense.id]);
    });
  }

  async getTotalSpendingByDateRange({
    start,
    end,
  }: ExpenseDateRange): Promise<number> {
    const result = await this.db.execute(
      `SELECT COALESCE(SUM(amount), 0) as total 
      FROM expenses 
      WHERE date >= ? AND date <= ?
      `,
      [start, end],
    );

    return parseInt(result.rows[0]?.total?.toString() ?? "0");
  }

  async getExpensesByDateRange({
    start,
    end,
  }: ExpenseDateRange): Promise<Expense[]> {
    const result = await this.db.execute(
      `SELECT * FROM expenses WHERE date >= ? AND date <= ? ORDER BY date DESC`,
      [start, end],
    );
    return result.rows as Expense[];
  }

  private toFtsQuery(q: string): string {
    return q
      .trim()
      .split(/\s+/)
      .map((w) => `${w.replace(/'/g, "''")}*`)
      .join(" AND ");
  }

  async search(
    { start, end }: ExpenseDateRange,
    query: string,
  ): Promise<Expense[]> {
    const q = query.trim();
    if (!q) return [];

    const ftsQuery = this.toFtsQuery(query);

    const sql = `
    SELECT e.*
    FROM expenses_fts
    JOIN expenses e ON e.id = expenses_fts.rowid
    WHERE expenses_fts MATCH ?
      AND e.date >= ?
      AND e.date <= ?
    ORDER BY bm25(expenses_fts), e.date DESC
    `;

    const result = await this.db.execute(sql, [ftsQuery, start, end]);
    return result.rows as Expense[];
  }

  watchExpensesByDateRange(
    range: ExpenseDateRange,
    onChange: (expenses: Expense[]) => void,
  ): Unsubscribe {
    const unsubscribe = this.db.reactiveExecute({
      query: `SELECT * FROM expenses WHERE date >= ? AND date <= ? ORDER BY date DESC`,
      fireOn: [{ table: "expenses" }],
      callback: (result: QueryResult) => {
        onChange(result.rows as Expense[]);
      },
      arguments: [range.start, range.end],
    });

    return unsubscribe;
  }

  watchTotalSpendingByDateRange(
    range: ExpenseDateRange,
    onChange: (total: number) => void,
  ): Unsubscribe {
    const unsubscribe = this.db.reactiveExecute({
      query: `
      SELECT COALESCE(SUM(amount), 0) as total
      FROM expenses
      WHERE date >= ? AND date <= ?
      `,
      fireOn: [{ table: "expenses" }],
      callback: (result: QueryResult) => {
        const value: number = parseInt(
          result.rows[0]?.total?.toString() ?? "0",
        );
        onChange(value);
      },
      arguments: [range.start, range.end],
    });

    return unsubscribe;
  }
}

export const expenseRepository: IExpenseRepository =
  new SqliteExpenseRepository(database);
