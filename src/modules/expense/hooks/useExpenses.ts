import { db, Expense, ExpenseRepository } from "@/app/db";
import { colors, typography } from "@/core/theme";
import { QueryResult } from "@op-engineering/op-sqlite";
import dayjs from "dayjs";
import { useEffect, useState } from "react";
import { TextStyle } from "react-native";
import { barDataItem } from "react-native-gifted-charts";
import { DAY_IN_A_WEEK } from "../utils";

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [expensesByDate, setExpensesByDate] = useState<Expense[]>([]);
  const [expensesDate, setExpensesDate] = useState<string | null>(null);
  const [totalAmountByDateRange, setTotalAmountByDateRange] =
    useState<number>(0);
  const [chartData, setChartData] = useState<barDataItem[]>([]);
  const [currentMonthTotalSpend, setCurrentMonthTotalSpend] =
    useState<number>(0);

  /**
   * Get all expenses on mount
   */
  useEffect(() => {
    async function initChart() {
      getChartData().then(setChartData);
      getCurrentMonthTotalSpend().then(setCurrentMonthTotalSpend);
    }

    ExpenseRepository.getAll().then(setExpenses);
    initChart();
  }, []);

  /**
   * Listen expenses db changes and update expense state
   */
  useEffect(() => {
    const unsubscribe = db.reactiveExecute({
      query: `SELECT * FROM expenses ORDER BY date DESC`,
      fireOn: [{ table: "expenses" }],
      callback: (result: QueryResult) => {
        setExpenses(result.rows as Expense[]);
      },
      arguments: [],
    });

    return () => unsubscribe();
  }, []);

  /**
   * Listen today expenses change
   */
  useEffect(() => {
    if (!expensesDate) return;

    const start = dayjs(expensesDate).startOf("day").toISOString();
    const end = dayjs(expensesDate).endOf("day").toISOString();

    const unsubscribeExpensesByDate = db.reactiveExecute({
      query: `SELECT * FROM expenses WHERE date >= ? AND date <= ? ORDER BY date DESC`,
      fireOn: [{ table: "expenses" }],
      callback: (result: QueryResult) => {
        setExpensesByDate(result.rows as Expense[]);
      },
      arguments: [start, end],
    });

    return () => unsubscribeExpensesByDate();
  }, [expensesDate]);

  /**
   * Listen this month expenses change
   */
  useEffect(() => {
    const startOfMonth = dayjs().startOf("month").toISOString();
    const endOfMonth = dayjs().endOf("month").toISOString();

    const unsubscribe = db.reactiveExecute({
      query: `SELECT * FROM expenses WHERE date >= ? AND date <= ? ORDER BY date ASC`,
      fireOn: [{ table: "expenses" }],
      callback: async (result: QueryResult) => {
        getChartData().then(setChartData);
        getCurrentMonthTotalSpend().then(setCurrentMonthTotalSpend);
      },
      arguments: [startOfMonth, endOfMonth],
    });

    return () => unsubscribe();
  }, []);

  /**
   * Listen this week expenses change.
   * Then get the total amount spent of it.
   */
  useEffect(() => {
    const start = dayjs().startOf("isoWeek").toISOString();
    const end = dayjs().endOf("isoWeek").toISOString();

    ExpenseRepository.getTotalAmountByDateRange(start, end).then(
      setTotalAmountByDateRange
    );

    const unsubscribe = db.reactiveExecute({
      query: `
      SELECT COALESCE(SUM(amount), 0) as total 
      FROM expenses 
      WHERE date >= ? AND date <= ?
      `,
      fireOn: [{ table: "expenses" }],
      callback: (result: QueryResult) => {
        const value = parseInt(result.rows[0]?.total?.toString() ?? "0");
        setTotalAmountByDateRange(value);
      },
      arguments: [start, end],
    });

    return () => unsubscribe();
  }, []);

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
    ExpenseRepository.getAll().then(setExpenses);
  }

  async function getExpensesByDate(date: string) {
    setExpensesDate(date);
    ExpenseRepository.getAllByDate(date).then(setExpensesByDate);
  }

  function getWeeksRangeOfMonthStr(date = dayjs()): string[] {
    const dayOfMonth = date.endOf("month").date();
    const value: string[] = [];

    for (let start = 1; start <= dayOfMonth; start += DAY_IN_A_WEEK) {
      const end = Math.min(start + (DAY_IN_A_WEEK - 1), dayOfMonth);
      value.push(start === end ? `${start}` : `${start}-${end}`);
    }

    return value;
  }

  const currentDay = dayjs().date();

  const currentWeekLabelStyle: TextStyle = {
    ...typography.heading5,
    ...typography.semibold,
    color: colors.purple,
    textDecorationLine: "underline",
  };

  async function getChartData(): Promise<barDataItem[]> {
    const value: barDataItem[] = [];
    const weeksRange = getWeeksRangeOfMonthStr();

    for (const wr of weeksRange) {
      const [startStr, endStr] = wr.split("-");
      const start = Number(startStr);
      const end = Number(endStr ?? startStr);

      const isCurrentWeek = currentDay >= start && currentDay <= end;

      const startDate = dayjs().date(start).startOf("day").toISOString();
      const endDate = dayjs().date(end).endOf("day").toISOString();

      const totalAmountOfWeek =
        await ExpenseRepository.getTotalAmountByDateRange(startDate, endDate);

      value.push({
        label: wr,
        value: totalAmountOfWeek,
        labelTextStyle: isCurrentWeek ? currentWeekLabelStyle : undefined,
      });
    }

    return value;
  }

  async function getCurrentMonthTotalSpend(): Promise<number> {
    const startDate = dayjs().startOf("month").toISOString();
    const endDate = dayjs().endOf("month").toISOString();

    const value = await ExpenseRepository.getTotalAmountByDateRange(
      startDate,
      endDate
    );

    return value;
  }

  return {
    expenses,
    create,
    update,
    remove,
    refetch,
    getExpensesByDate,
    expensesByDate,
    totalAmountByDateRange,
    chartData,
    currentMonthTotalSpend,
  };
}
