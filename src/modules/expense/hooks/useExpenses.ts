import { typography } from "@/core/theme";
import dayjs from "dayjs";
import { useEffect, useMemo, useState } from "react";
import { TextStyle } from "react-native";
import type { barDataItem } from "react-native-gifted-charts";
import { useUnistyles } from "react-native-unistyles";
import type { Expense } from "../db";
import type { ExpenseDateRange, IExpenseRepository } from "../repositories";
import { DAY_IN_A_WEEK } from "../utils";

function getWeeksRangeOfMonthStr(date: string): string[] {
  const dayOfMonth = dayjs(date).endOf("month").date();
  const value: string[] = [];

  for (let start = 1; start <= dayOfMonth; start += DAY_IN_A_WEEK) {
    const end = Math.min(start + (DAY_IN_A_WEEK - 1), dayOfMonth);
    value.push(start === end ? `${start}` : `${start}-${end}`);
  }

  return value;
}

export function useExpenses(repository: IExpenseRepository) {
  const { theme } = useUnistyles();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [monthExpenses, setMonthExpenses] = useState<Expense[]>([]);
  const [expensesByASingleDay, setExpensesByASingleDay] = useState<Expense[]>(
    [],
  );
  const [dateRange, setDateRange] = useState<ExpenseDateRange>(() => ({
    // Default to current month
    start: dayjs().startOf("month").toISOString(),
    end: dayjs().endOf("month").toISOString(),
  }));
  const [singleDayDateRange, setSingleDayDateRange] =
    useState<ExpenseDateRange | null>(null);

  const [totalSpending, setTotalSpending] = useState<number>(0);

  /**
   * Listen on clicked day expenses change
   */
  useEffect(() => {
    if (!singleDayDateRange) return;

    const unsubscribe = repository.watchExpensesByDateRange(
      singleDayDateRange,
      setExpensesByASingleDay,
    );

    return () => unsubscribe();
  }, [repository, singleDayDateRange]);

  useEffect(() => {
    // Populate expense data
    repository.getExpensesByDateRange(dateRange).then((result) => {
      setExpenses(result);
      setMonthExpenses(result);
    });

    // Reactively update expense list and chart when expense change
    const unsubscribe1 = repository.watchExpensesByDateRange(
      { start: dateRange.start, end: dateRange.end },
      (expenses) => {
        setExpenses(expenses);
        setMonthExpenses(expenses);
      },
    );

    // Populate total spending
    repository.getTotalSpendingByDateRange(dateRange).then(setTotalSpending);

    // Reactively update total spending when expense change
    const unsubscribe2 = repository.watchTotalSpendingByDateRange(
      dateRange,
      setTotalSpending,
    );

    return () => {
      unsubscribe1();
      unsubscribe2();
    };
  }, [dateRange, repository]);

  async function create(expense: Omit<Expense, "id">) {
    try {
      await repository.create(expense);
    } catch (error) {
      console.log("create error", error);
    }
  }

  async function update(expense: Expense) {
    try {
      await repository.update(expense);
    } catch (error) {
      console.log("update error", error);
    }
  }

  async function remove(expense: Expense) {
    try {
      await repository.remove(expense);
    } catch (error) {
      console.log("remove error", error);
    }
  }

  async function refetch() {
    repository.getExpensesByDateRange(dateRange).then((result) => {
      setExpenses(result);
      setMonthExpenses(result);
    });
  }

  async function getExpensesByASingleDay(date: string) {
    const startOfDay = dayjs(date).startOf("day").toISOString();
    const endOfDay = dayjs(date).endOf("day").toISOString();

    setSingleDayDateRange({ start: startOfDay, end: endOfDay });
    repository
      .getExpensesByDateRange({
        start: startOfDay,
        end: endOfDay,
      })
      .then(setExpensesByASingleDay);
  }

  const chartData = useMemo(() => {
    const weeksRange = getWeeksRangeOfMonthStr(dateRange.end);
    const weeklyTotals = weeksRange.map(() => 0);
    const currentDate = dayjs();
    const isCurrentMonth = dayjs(dateRange.start).isSame(currentDate, "month");
    const todayDate = currentDate.date();
    const currentWeekLabelStyle: TextStyle = {
      ...typography.heading5,
      ...typography.semibold,
      color: theme.colors.accents.storm,
      textDecorationLine: "underline",
    };

    for (const expense of monthExpenses) {
      const dayOfMonth = dayjs(expense.date).date();
      const weekIndex = Math.floor((dayOfMonth - 1) / DAY_IN_A_WEEK);

      if (weekIndex >= 0 && weekIndex < weeklyTotals.length) {
        weeklyTotals[weekIndex] += expense.amount;
      }
    }

    return weeksRange.map<barDataItem>((wr, index) => {
      const [startStr, endStr] = wr.split("-");
      const start = Number(startStr);
      const end = Number(endStr ?? startStr);
      const isCurrentWeek =
        isCurrentMonth && todayDate >= start && todayDate <= end;

      return {
        label: wr,
        value: weeklyTotals[index],
        labelTextStyle: isCurrentWeek ? currentWeekLabelStyle : undefined,
      };
    });
  }, [
    dateRange.end,
    dateRange.start,
    monthExpenses,
    theme.colors.accents.storm,
  ]);

  async function search(query: string) {
    await repository.search(dateRange, query).then(setExpenses);
  }

  return {
    expenses,
    create,
    update,
    remove,
    refetch,
    getExpensesByASingleDay,
    expensesByASingleDay,
    chartData,
    totalSpending,
    dateRange,
    setDateRange,
    search,
  };
}
