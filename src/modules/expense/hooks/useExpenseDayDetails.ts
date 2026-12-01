import type { Dayjs } from "dayjs";
import { useEffect, useState } from "react";
import type { Expense } from "../db";
import type { ExpenseDateRange } from "../domain";
import {
  isExpenseRepositoryError,
  type ExpenseRepositoryError,
} from "../errors";
import type { ExpenseReader, Unsubscribe } from "../repositories";

export function useExpenseDayDetails(repository: ExpenseReader) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [dateRange, setDateRange] = useState<ExpenseDateRange | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const [loadError, setLoadError] = useState<ExpenseRepositoryError | null>(
    null,
  );

  useEffect(() => {
    if (!dateRange) return;

    let unsubscribe: Unsubscribe | undefined;

    try {
      unsubscribe = repository.watchExpensesByDateRange(dateRange, setExpenses);
    } catch (error) {
      if (isExpenseRepositoryError(error)) {
        setLoadError(error);
      }
    }

    return () => unsubscribe?.();
  }, [dateRange, repository]);

  async function loadByDate(date: Dayjs) {
    const nextDateRange: ExpenseDateRange = {
      start: date.startOf("day").toISOString(),
      end: date.endOf("day").toISOString(),
    };

    setDateRange(nextDateRange);
    setLoadError(null);
    setIsLoading(true);

    // The repository watcher only emits after a database update, so this
    // initial read is required before the watcher can keep the sheet current.
    try {
      const result = await repository.getExpensesByDateRange(nextDateRange);
      setExpenses(result);
    } catch (error) {
      if (isExpenseRepositoryError(error)) {
        setLoadError(error);
      }
    } finally {
      setIsLoading(false);
    }
  }

  return {
    expenses,
    dateRange,
    loadByDate,
    loadError,
    isLoading,
  };
}
