import dayjs from "dayjs";
import type { Expense } from "./expense";
import { getFriendlyDay } from "../utils"; // FIXME: ask gpt to evaluate this penempatan
import type { ExpenseListRow } from "./expense-list.types";

export function selectExpenseList(expenses: Expense[]) {
  if (expenses.length === 0) {
    return {
      groupedExpenses: [] as ExpenseListRow[],
      stickyIndices: [] as number[],
    };
  }

  const preparedExpenses = expenses.map((expense) => ({
    data: expense,
    timestamp: Date.parse(expense.date),
  }));
  let isSortedNewestFirst = true;

  for (let i = 1; i < preparedExpenses.length; i++) {
    if (preparedExpenses[i - 1].timestamp < preparedExpenses[i].timestamp) {
      isSortedNewestFirst = false;
      break;
    }
  }

  const sortedExpenses = isSortedNewestFirst
    ? preparedExpenses
    : [...preparedExpenses].sort((a, b) => b.timestamp - a.timestamp);

  const grouped = new Map<
    string,
    {
      date: dayjs.Dayjs;
      dayKey: string;
      expenses: { data: Expense; timestamp: number }[];
      totalAmount: number;
    }
  >();

  for (const expense of sortedExpenses) {
    const expenseDate = dayjs(expense.data.date);
    const day = expenseDate.startOf("day");
    const dayKey = day.toISOString();
    const group = grouped.get(dayKey);

    if (group) {
      group.expenses.push(expense);
      group.totalAmount += expense.data.amount;
      continue;
    }

    grouped.set(dayKey, {
      date: day,
      dayKey,
      expenses: [expense],
      totalAmount: expense.data.amount,
    });
  }

  const result: ExpenseListRow[] = [];
  const headerIndices: number[] = [];

  for (const group of grouped.values()) {
    headerIndices.push(result.length);

    result.push({
      type: "header",
      displayDate: getFriendlyDay(group.date),
      date: group.dayKey,
      totalAmount: group.totalAmount,
      id: `header-${group.dayKey}`,
    });

    for (let j = 0; j < group.expenses.length; j++) {
      const expense = group.expenses[j].data;
      result.push({
        type: "item",
        data: expense,
        id: `expense-${expense.id}`,
        isFirst: j === 0,
        isLast: j === group.expenses.length - 1,
      });
    }
  }

  return { groupedExpenses: result, stickyIndices: headerIndices };
}
