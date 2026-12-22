import type { Dayjs } from "dayjs";
import type { Expense } from "./expense";

export function calculateTodayAmount(
  expenses: Expense[],
  dateStart: Dayjs,
  now: Dayjs,
): number {
  const isCurrentMonth = dateStart.isSame(now, "month");

  if (!isCurrentMonth) {
    return 0;
  }

  const startOfToday = now.startOf("day").valueOf();
  const endOfToday = now.endOf("day").valueOf();

  return expenses.reduce((total, expense) => {
    const expenseDate = Date.parse(expense.date);

    if (expenseDate >= startOfToday && expenseDate <= endOfToday) {
      return total + expense.amount;
    }

    return total;
  }, 0);
}

export function calculateAvgDailyAmount(
  dateStart: Dayjs,
  totalSpending: number,
  now: Dayjs,
): number {
  const isCurrentMonth = dateStart.isSame(now, "month");
  const daysForAverage = isCurrentMonth ? now.date() : dateStart.daysInMonth();

  return daysForAverage > 0 ? totalSpending / daysForAverage : 0;
}
