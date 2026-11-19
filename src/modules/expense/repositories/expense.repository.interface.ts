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
