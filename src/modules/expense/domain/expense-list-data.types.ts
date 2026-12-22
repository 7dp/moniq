import type { Expense } from "./expense";

type ExpenseListItem = {
  type: "item";
  data: Expense;
  id: string;
  isFirst: boolean;
  isLast: boolean;
};

export type ExpenseListGroupHeader = {
  type: "header";
  date: string;
  totalAmount: number;
  id: string;
};

export type ExpenseListDataRow = ExpenseListItem | ExpenseListGroupHeader;
