import type { ExpenseRow } from "../db/types";
import { normalizeExpenseDate, type Expense } from "../domain";

export function expenseRowToDomain(row: ExpenseRow): Expense {
  return {
    id: row.id,
    name: row.name,
    amount: row.amount,
    date: row.date,
    type: row.type,
    category: row.category as Expense["category"],
    paymentMethod: row.payment_method as Expense["paymentMethod"],
  };
}

export function expenseDomainToRow(
  expense: Omit<Expense, "id">,
): Omit<ExpenseRow, "id"> {
  return {
    name: expense.name,
    amount: expense.amount,
    date: normalizeExpenseDate(expense.date),
    type: expense.type,
    category: expense.category,
    payment_method: expense.paymentMethod,
  };
}

export function updatedExpenseDomainToRow(expense: Expense): ExpenseRow {
  return {
    ...expenseDomainToRow(expense),
    id: expense.id,
  };
}
