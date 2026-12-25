import type { DB, QueryResult } from "@op-engineering/op-sqlite";
import type { ExpenseRow } from "../db/types";
import type { Expense, ExpenseDateRange } from "../domain";
import { ExpenseRepositoryError } from "../errors";
import {
  expenseDomainToRow,
  expenseRowToDomain,
  updatedExpenseDomainToRow,
} from "./expense.mapper";
import type {
  ExpenseRepository,
  Unsubscribe,
} from "./expense.repository.interface";

export class SqliteExpenseRepository implements ExpenseRepository {
  constructor(private readonly db: DB) {}

  async create(expense: Omit<Expense, "id">): Promise<void> {
    try {
      const row = expenseDomainToRow(expense);

      await this.db.transaction(async (tx) => {
        await tx.execute(
          `INSERT INTO expenses (name, amount, date, type, category, payment_method) VALUES (?, ?, ?, ?, ?, ?)`,
          [
            row.name,
            row.amount,
            row.date,
            row.type,
            row.category,
            row.payment_method,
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
      const row = updatedExpenseDomainToRow(expense);

      await this.db.transaction(async (tx) => {
        await tx.execute(
          `UPDATE expenses
            SET 
              name = ?,
              amount = ?,
              date = ?
            WHERE id = ?
          `,
          [row.name, row.amount, row.date, row.id],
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

      return (result.rows as ExpenseRow[]).map(expenseRowToDomain);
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
      return (result.rows as ExpenseRow[]).map(expenseRowToDomain);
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
          onChange((result.rows as ExpenseRow[]).map(expenseRowToDomain));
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

  async getAll(): Promise<Expense[]> {
    try {
      const result = await this.db.execute(
        "SELECT * FROM expenses ORDER BY date ASC, id ASC",
      );
      return (result.rows as ExpenseRow[]).map(expenseRowToDomain);
    } catch (cause) {
      throw new ExpenseRepositoryError(
        "READ_FAILED",
        "Failed to export expenses",
        { cause },
      );
    }
  }

  async count(): Promise<number> {
    try {
      const result = await this.db.execute(
        "SELECT COUNT(*) AS count FROM expenses",
      );
      return Number(result.rows[0].count);
    } catch (cause) {
      throw new ExpenseRepositoryError(
        "READ_FAILED",
        "Failed to count expenses",
        { cause },
      );
    }
  }

  async append(expenses: Omit<Expense, "id">[]): Promise<void> {
    try {
      await this.db.transaction(async (tx) => {
        for (const expense of expenses) {
          const row = expenseDomainToRow(expense);
          await tx.execute(
            "INSERT INTO expenses (name, amount, date, type, category, payment_method) VALUES (?, ?, ?, ?, ?, ?)",
            [
              row.name,
              row.amount,
              row.date,
              row.type,
              row.category,
              row.payment_method,
            ],
          );
        }
      });
    } catch (cause) {
      throw new ExpenseRepositoryError(
        "IMPORT_FAILED",
        "Failed to import expenses",
        { cause },
      );
    }
  }

  async replaceAll(expenses: Expense[]): Promise<void> {
    try {
      await this.db.transaction(async (tx) => {
        await tx.execute("DELETE FROM expenses");
        let maxId = 0;
        for (const expense of expenses) {
          const row = updatedExpenseDomainToRow(expense);
          await tx.execute(
            "INSERT INTO expenses (id, name, amount, date, type, category, payment_method) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [
              row.id,
              row.name,
              row.amount,
              row.date,
              row.type,
              row.category,
              row.payment_method,
            ],
          );
          if (row.id > maxId) maxId = row.id;
        }
        await tx.execute("DELETE FROM sqlite_sequence WHERE name = 'expenses'");
        await tx.execute(
          "INSERT INTO sqlite_sequence (name, seq) VALUES ('expenses', ?)",
          [maxId],
        );
      });
    } catch (cause) {
      throw new ExpenseRepositoryError(
        "IMPORT_FAILED",
        "Failed to restore expenses",
        { cause },
      );
    }
  }
}
