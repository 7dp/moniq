import dayjs, { type Dayjs } from "dayjs";
import type { Expense } from "./expense";
import { DAY_IN_A_WEEK } from "./expense.constants";

export type ExpenseChartPoint = {
  label: string;
  value: number;
  isCurrentWeek: boolean;
};

function getWeeksRangeOfMonthStr(date: Dayjs): string[] {
  const dayOfMonth = date.endOf("month").date();
  const value: string[] = [];

  for (let start = 1; start <= dayOfMonth; start += DAY_IN_A_WEEK) {
    const end = Math.min(start + (DAY_IN_A_WEEK - 1), dayOfMonth);
    value.push(start === end ? `${start}` : `${start}-${end}`);
  }

  return value;
}

export function calculateExpenseChartPoints(
  expenses: Expense[],
  dateRangeStart: Dayjs,
  dateRangeEnd: Dayjs,
  now: Dayjs,
): ExpenseChartPoint[] {
  const weeksRange = getWeeksRangeOfMonthStr(dateRangeEnd);
  const weeklyTotals = weeksRange.map(() => 0);

  const isCurrentMonth = dateRangeStart.isSame(now, "month");
  const todayDate = now.date();

  for (const expense of expenses) {
    const dayOfMonth = dayjs(expense.date).date();
    const weekIndex = Math.floor((dayOfMonth - 1) / DAY_IN_A_WEEK);

    if (weekIndex >= 0 && weekIndex < weeklyTotals.length) {
      weeklyTotals[weekIndex] += expense.amount;
    }
  }

  return weeksRange.map((label, index) => {
    const [startString, endString] = label.split("-");
    const start = Number(startString);
    const end = Number(endString ?? startString);

    return {
      label,
      value: weeklyTotals[index],
      isCurrentWeek: isCurrentMonth && todayDate >= start && todayDate <= end,
    };
  });
}
