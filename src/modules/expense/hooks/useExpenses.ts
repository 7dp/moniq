import { typography } from "@/core/theme";
import dayjs from "dayjs";
import { useEffect, useMemo, useState } from "react";
import { TextStyle } from "react-native";
import type { barDataItem } from "react-native-gifted-charts";
import { useUnistyles } from "react-native-unistyles";
import type { Expense } from "../db";
import {
  isExpenseRepositoryError,
  type ExpenseRepositoryError,
} from "../errors";
import type {
  ExpenseDateRange,
  IExpenseRepository,
  Unsubscribe,
} from "../repositories";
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

  const [loadError, setLoadError] = useState<ExpenseRepositoryError | null>(
    null,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Listen on clicked day expenses change
  useEffect(() => {
    if (!singleDayDateRange) return;

    let unsubscribe: Unsubscribe | undefined;

    try {
      unsubscribe = repository.watchExpensesByDateRange(
        singleDayDateRange,
        setExpensesByASingleDay,
      );
    } catch (error) {
      if (isExpenseRepositoryError(error)) {
        setLoadError(error);
      }
      throw error;
    }

    return () => unsubscribe?.();
  }, [repository, singleDayDateRange]);

  // Populate expenses
  useEffect(() => {
    let active = true;

    async function loadExpenses() {
      setIsLoading(true);
      setLoadError(null);

      try {
        const result = await repository.getExpensesByDateRange(dateRange);

        if (!active) return;

        setExpenses(result);
        setMonthExpenses(result);
      } catch (error) {
        if (!active) return;

        if (isExpenseRepositoryError(error)) {
          setLoadError(error);
        }
        throw error;
      } finally {
        if (!active) return;

        setIsLoading(false);
      }
    }

    loadExpenses();

    return () => {
      active = false;
    };
  }, [dateRange, repository]);

  // Populate total spending
  useEffect(() => {
    async function loadTotalSpending() {
      setLoadError(null);

      try {
        const total = await repository.getTotalSpendingByDateRange(dateRange);
        setTotalSpending(total);
      } catch (error) {
        if (isExpenseRepositoryError(error)) {
          setLoadError(error);
        }
        throw error;
      }
    }

    loadTotalSpending();
  }, [repository, dateRange]);

  // Update expenses list and chart on expenses change
  useEffect(() => {
    let unsubscribe: Unsubscribe | undefined;

    setLoadError(null);

    try {
      unsubscribe = repository.watchExpensesByDateRange(
        { start: dateRange.start, end: dateRange.end },
        (expenses) => {
          setExpenses(expenses);
          setMonthExpenses(expenses);
        },
      );
    } catch (error) {
      if (isExpenseRepositoryError(error)) {
        setLoadError(error);
      }
      throw error;
    }

    return () => unsubscribe?.();
  }, [repository, dateRange]);

  // Update total spending on expenses change
  useEffect(() => {
    let unsubscribe: Unsubscribe | undefined;

    setLoadError(null);

    try {
      unsubscribe = repository.watchTotalSpendingByDateRange(
        dateRange,
        setTotalSpending,
      );
    } catch (error) {
      if (isExpenseRepositoryError(error)) {
        setLoadError(error);
      }
      throw error;
    }

    return () => {
      unsubscribe?.();
    };
  }, [repository, dateRange]);

  async function create(expense: Omit<Expense, "id">) {
    setIsSaving(true);

    try {
      await repository.create(expense);
    } catch (error) {
      throw error;
    } finally {
      setIsSaving(false);
    }
  }

  async function update(expense: Expense) {
    setIsSaving(true);

    try {
      await repository.update(expense);
    } catch (error) {
      throw error;
    } finally {
      setIsSaving(false);
    }
  }

  async function remove(expense: Expense) {
    setIsSaving(true);

    try {
      await repository.remove(expense);
    } catch (error) {
      throw error;
    } finally {
      setIsSaving(false);
    }
  }

  async function refetch() {
    setIsLoading(true);
    setLoadError(null);

    try {
      const expenses = await repository.getExpensesByDateRange(dateRange);
      setExpenses(expenses);
      setMonthExpenses(expenses);
    } catch (error) {
      if (isExpenseRepositoryError(error)) {
        setLoadError(error);
      }
      throw error;
    } finally {
      setIsLoading(false);
    }
  }

  async function getExpensesByASingleDay(date: string) {
    const startOfDay = dayjs(date).startOf("day").toISOString();
    const endOfDay = dayjs(date).endOf("day").toISOString();

    setSingleDayDateRange({ start: startOfDay, end: endOfDay });

    try {
      const expenses = await repository.getExpensesByDateRange({
        start: startOfDay,
        end: endOfDay,
      });
      setExpensesByASingleDay(expenses);
    } catch (error) {
      if (isExpenseRepositoryError(error)) {
        setLoadError(error);
      }
      throw error;
    }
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
    try {
      const expenses = await repository.search(dateRange, query);
      setExpenses(expenses);
    } catch (error) {
      throw error;
    }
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
    loadError,
    isSaving,
    isLoading,
  };
}
