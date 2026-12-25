import type { Expense } from "./expense";
import { MAX_EXPENSE_NAME_LENGTH } from "./expense.constants";

const THOUSAND = 1000;

export type ExpenseFormValues = {
  name: string;
  amount: string;
  date: string;
};

export class InvalidExpenseAmountError extends Error {
  constructor() {
    super("Nominal expense tidak valid.");
  }
}

export function parseExpenseFormAmount(rawAmount: string, isKUom: boolean) {
  const input = rawAmount.trim();
  if (!input) return null;
  const validFormat = isKUom
    ? /^\d+(?:[.,]\d{1,3})?$/.test(input)
    : /^(?:\d+|\d{1,3}(?:[.,]\d{3})+)$/.test(input);
  if (!validFormat) return null;
  const normalized = isKUom
    ? input.replace(",", ".")
    : input.replace(/[.,]/g, "");
  const amount = Number(normalized);
  const rupiah = Math.round(amount * (isKUom ? THOUSAND : 1));
  return Number.isSafeInteger(rupiah) ? rupiah : null;
}

export function formatExpenseFormAmount(amount: number, isKUom: boolean) {
  return (amount / (isKUom ? THOUSAND : 1)).toString();
}

function requireExpenseAmount(rawAmount: string, isKUom: boolean) {
  const amount = parseExpenseFormAmount(rawAmount, isKUom);
  if (amount === null) throw new InvalidExpenseAmountError();
  return amount;
}

function requireExpenseName(rawName: string) {
  const name = rawName.trim();
  if (!name || name.length > MAX_EXPENSE_NAME_LENGTH)
    throw new Error("Nama expense harus 1-50 karakter.");
  return name;
}

export function toNewExpense(
  values: ExpenseFormValues,
  isKUom: boolean,
): Omit<Expense, "id"> {
  return {
    name: requireExpenseName(values.name),
    amount: requireExpenseAmount(values.amount, isKUom),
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
    name: requireExpenseName(values.name),
    amount: requireExpenseAmount(values.amount, isKUom),
    date: values.date,
  };
}
