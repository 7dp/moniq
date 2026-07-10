import { db } from "@/app/db";
import { typography } from "@/core/theme";
import { QueryResult } from "@op-engineering/op-sqlite";
import dayjs from "dayjs";
import { useEffect, useMemo, useState } from "react";
import { TextStyle } from "react-native";
import { barDataItem } from "react-native-gifted-charts";
import { useUnistyles } from "react-native-unistyles";
import { Expense } from "../db";
import { ExpenseRepository } from "../repositories";
import { DAY_IN_A_WEEK } from "../utils";

export function useExpenses() {
  const { theme } = useUnistyles();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [monthExpenses, setMonthExpenses] = useState<Expense[]>([]);
  const [expensesByASingleDay, setExpensesByASingleDay] = useState<Expense[]>(
    []
  );
  const [dateRange, setDateRange] = useState<{ start: string; end: string }>(
    () => ({
      // Default to current month
      start: dayjs().startOf("month").toISOString(),
      end: dayjs().endOf("month").toISOString(),
    })
  );
  const [singleDayDateRange, setSingleDayDateRange] = useState<{
    start: string;
    end: string;
  } | null>(null);

  const [totalSpending, setTotalSpending] = useState<number>(0);

  /**
   * Listen on clicked day expenses change
   */
  useEffect(() => {
    if (!singleDayDateRange) return;

    const unsubscribe = db.reactiveExecute({
      query: `SELECT * FROM expenses WHERE date >= ? AND date <= ? ORDER BY date DESC`,
      fireOn: [{ table: "expenses" }],
      callback: (result: QueryResult) => {
        setExpensesByASingleDay(result.rows as Expense[]);
      },
      arguments: [singleDayDateRange.start, singleDayDateRange.end],
    });

    return () => unsubscribe();
  }, [singleDayDateRange]);

  useEffect(() => {
    // Populate expense data
    ExpenseRepository.getExpensesByDateRange(dateRange).then((result) => {
      setExpenses(result);
      setMonthExpenses(result);
    });

    // Reactively update expense list and chart when expense change
    const unsubscribe1 = db.reactiveExecute({
      query: `SELECT * FROM expenses WHERE date >= ? AND date <= ? ORDER BY date DESC`,
      fireOn: [{ table: "expenses" }],
      callback: (result: QueryResult) => {
        const rows = result.rows as Expense[];

        setExpenses(rows);
        setMonthExpenses(rows);
      },
      arguments: [dateRange.start, dateRange.end],
    });

    // Populate total spending
    ExpenseRepository.getTotalSpendingByDateRange(dateRange).then(
      setTotalSpending
    );

    // Reactively update total spending when expense change
    const unsubscribe2 = db.reactiveExecute({
      query: `
      SELECT COALESCE(SUM(amount), 0) as total 
      FROM expenses 
      WHERE date >= ? AND date <= ?
      `,
      fireOn: [{ table: "expenses" }],
      callback: (result: QueryResult) => {
        const value: number = parseInt(
          result.rows[0]?.total?.toString() ?? "0"
        );
        setTotalSpending(value);
      },
      arguments: [dateRange.start, dateRange.end],
    });

    return () => {
      unsubscribe1();
      unsubscribe2();
    };
  }, [dateRange]);

  async function create(expense: Omit<Expense, "id">) {
    await ExpenseRepository.create(expense);
  }

  async function update(expense: Expense) {
    await ExpenseRepository.update(expense);
  }

  async function remove(expense: Expense) {
    await ExpenseRepository.remove(expense);
  }

  async function refetch() {
    ExpenseRepository.getExpensesByDateRange(dateRange).then((result) => {
      setExpenses(result);
      setMonthExpenses(result);
    });
  }

  async function getExpensesByASingleDay(date: string) {
    const startOfDay = dayjs(date).startOf("day").toISOString();
    const endOfDay = dayjs(date).endOf("day").toISOString();

    setSingleDayDateRange({ start: startOfDay, end: endOfDay });
    ExpenseRepository.getExpensesByDateRange({
      start: startOfDay,
      end: endOfDay,
    }).then(setExpensesByASingleDay);
  }

  function getWeeksRangeOfMonthStr(): string[] {
    const dayOfMonth: number = dayjs(dateRange.end).endOf("month").date();
    const value: string[] = [];

    for (let start = 1; start <= dayOfMonth; start += DAY_IN_A_WEEK) {
      const end = Math.min(start + (DAY_IN_A_WEEK - 1), dayOfMonth);
      value.push(start === end ? `${start}` : `${start}-${end}`);
    }

    return value;
  }

  const chartData = useMemo(() => {
    const weeksRange = getWeeksRangeOfMonthStr();
    const weeklyTotals = weeksRange.map(() => 0);
    const currentDate = dayjs();
    const isCurrentMonth = dayjs(dateRange.start).isSame(
      currentDate,
      "month"
    );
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
    await ExpenseRepository.search(dateRange, query).then(setExpenses);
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
