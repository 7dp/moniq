import dayjs, { type Dayjs } from "dayjs";
import {
  calculateExpenseChartPoints,
  type ExpenseChartPoint,
} from "./expense-chart.calculations";
import type { ExpenseDateRange } from "./expense-date-range";
import {
  calculateAvgDailyAmount,
  calculateTodayAmount,
} from "./expense-list.calculations";
import type { Expense } from "./expense";

export type ExpenseDashboardStats = {
  todayAmount: number;
  monthAmount: number;
  avgDailyAmount: number;
};

export function selectExpenseDashboard(
  expenses: Expense[],
  dateRange: ExpenseDateRange,
  now: Dayjs,
): { stats: ExpenseDashboardStats; chartPoints: ExpenseChartPoint[] } {
  const start = dayjs(dateRange.start);
  const monthAmount = expenses.reduce(
    (total, expense) => total + expense.amount,
    0,
  );

  return {
    stats: {
      todayAmount: calculateTodayAmount(expenses, start, now),
      monthAmount,
      avgDailyAmount: calculateAvgDailyAmount(start, monthAmount, now),
    },
    chartPoints: calculateExpenseChartPoints(
      expenses,
      start,
      dayjs(dateRange.end),
      now,
    ),
  };
}
