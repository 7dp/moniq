import type { Expense } from "../db";

type ExpenseListItem = {
  type: "item";
  data: Expense;
  id: string;
  isFirst: boolean;
  isLast: boolean;
};

export type ExpenseListHeader = {
  type: "header";
  date: string;
  displayDate: string;
  totalAmount: number;
  id: string;
};

export type ExpenseListRow = ExpenseListItem | ExpenseListHeader;
