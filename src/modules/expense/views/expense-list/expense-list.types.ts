import type { ExpenseListDataRow, ExpenseListGroupHeader } from "../../domain";

export type ExpenseListHeader = ExpenseListGroupHeader & {
  displayDate: string;
};

export type ExpenseListRow =
  | Extract<ExpenseListDataRow, { type: "item" }>
  | ExpenseListHeader;
