import type { Expense, ExpenseDateRange } from "../domain";

export type Unsubscribe = () => void;

export interface ExpenseReader {
  getTotalSpendingByDateRange({
    start,
    end,
  }: ExpenseDateRange): Promise<number>;

  getExpensesByDateRange({ start, end }: ExpenseDateRange): Promise<Expense[]>;
  search({ start, end }: ExpenseDateRange, query: string): Promise<Expense[]>;

  /**
   * Subscribes to changes after registration.
   * The callback is not invoked with an initial snapshot.
   */
  watchExpensesByDateRange(
    range: ExpenseDateRange,
    onChange: (expenses: Expense[]) => void,
  ): Unsubscribe;

  /**
   * Subscribes to changes after registration.
   * The callback is not invoked with an initial snapshot.
   */
  watchTotalSpendingByDateRange(
    range: ExpenseDateRange,
    onChange: (total: number) => void,
  ): Unsubscribe;
}

export interface ExpenseWriter {
  create(expense: Omit<Expense, "id">): Promise<void>;
  update(expense: Expense): Promise<void>;
  remove(expense: Expense): Promise<void>;
}

export interface ExpenseImportExport {
  getAll(): Promise<Expense[]>;
  append(expenses: Omit<Expense, "id">[]): Promise<void>;
  replaceAll(expenses: Expense[]): Promise<void>;
  count(): Promise<number>;
}

export interface ExpenseRepository
  extends ExpenseReader, ExpenseWriter, ExpenseImportExport {}
