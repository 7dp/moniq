import type { Expense } from "./expense";

const THOUSAND = 1000;

export type ExpenseFormValues = {
  name: string;
  amount: string;
  date: string;
};

export function toNewExpense(
  values: ExpenseFormValues,
  isKUom: boolean,
): Omit<Expense, "id"> {
  return {
    name: values.name.trim(),
    amount: parseFloat(values.amount.trim()) * (isKUom ? THOUSAND : 1),
    date: values.date,
    type: "expense",
    category: "Lainnya",
    paymentMethod: "Cash",
  };
}

export function toUpdatedExpense(
  expense: Expense,
  values: ExpenseFormValues,
  isKUom: boolean,
): Expense {
  return {
    ...expense,
    name: values.name.trim(),
    amount: parseFloat(values.amount.trim()) * (isKUom ? THOUSAND : 1),
    date: values.date,
  };
}
