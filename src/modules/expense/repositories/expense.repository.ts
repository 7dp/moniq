import { db as database } from "@/app/db";
import { QueryResult } from "@op-engineering/op-sqlite";
import { Expense } from "../db";
import { ExpenseRepositoryError } from "../errors";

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

export class SqliteExpenseRepository implements IExpenseRepository {
  constructor(private readonly db: typeof database) {}

  async create(expense: Omit<Expense, "id">): Promise<void> {
    try {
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
    } catch (cause) {
      throw new ExpenseRepositoryError(
        "CREATE_FAILED",
        "Failed to create expense",
        { cause },
      );
    }
  }

  async update(expense: Expense): Promise<void> {
    try {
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
    } catch (cause) {
      throw new ExpenseRepositoryError(
        "UPDATE_FAILED",
        "Failed to update expense",
        {
          cause,
        },
      );
    }
  }

  async remove(expense: Expense): Promise<void> {
    try {
      await this.db.transaction(async (tx) => {
        await tx.execute(`DELETE FROM expenses WHERE id = ?`, [expense.id]);
      });
    } catch (cause) {
      throw new ExpenseRepositoryError(
        "REMOVE_FAILED",
        "Failed to remove expense",
        {
          cause,
        },
      );
    }
  }

  async getTotalSpendingByDateRange({
    start,
    end,
  }: ExpenseDateRange): Promise<number> {
    try {
      const result = await this.db.execute(
        `SELECT COALESCE(SUM(amount), 0) as total
      FROM expenses 
      WHERE date >= ? AND date <= ?
      `,
        [start, end],
      );

      return parseInt(result.rows[0]?.total?.toString() ?? "0");
    } catch (cause) {
      throw new ExpenseRepositoryError(
        "READ_FAILED",
        "Failed to read total spending",
        {
          cause,
        },
      );
    }
  }

  async getExpensesByDateRange({
    start,
    end,
  }: ExpenseDateRange): Promise<Expense[]> {
    try {
      const result = await this.db.execute(
        `SELECT * FROM expenses WHERE date >= ? AND date <= ? ORDER BY date DESC`,
        [start, end],
      );

      return result.rows as Expense[];
    } catch (cause) {
      throw new ExpenseRepositoryError(
        "READ_FAILED",
        "Failed to read expenses",
        { cause },
      );
    }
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
    try {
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
    } catch (cause) {
      throw new ExpenseRepositoryError(
        "SEARCH_FAILED",
        "Failed to search expense",
        { cause },
      );
    }
  }

  watchExpensesByDateRange(
    range: ExpenseDateRange,
    onChange: (expenses: Expense[]) => void,
  ): Unsubscribe {
    try {
      const unsubscribe = this.db.reactiveExecute({
        query: `SELECT * FROM expenses WHERE date >= ? AND date <= ? ORDER BY date DESC`,
        fireOn: [{ table: "expenses" }],
        callback: (result: QueryResult) => {
          onChange(result.rows as Expense[]);
        },
        arguments: [range.start, range.end],
      });

      return unsubscribe;
    } catch (cause) {
      throw new ExpenseRepositoryError(
        "WATCH_FAILED",
        "Failed to watch expenses",
        { cause },
      );
    }
  }

  watchTotalSpendingByDateRange(
    range: ExpenseDateRange,
    onChange: (total: number) => void,
  ): Unsubscribe {
    try {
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
    } catch (cause) {
      throw new ExpenseRepositoryError(
        "WATCH_FAILED",
        "Failed to watch total spending",
        { cause },
      );
    }
  }
}

export const expenseRepository: IExpenseRepository =
  new SqliteExpenseRepository(database);
