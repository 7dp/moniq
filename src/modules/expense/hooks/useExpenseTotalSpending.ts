import { useEffect, useState } from "react";
import type { ExpenseDateRange } from "../domain";
import {
  isExpenseRepositoryError,
  type ExpenseRepositoryError,
} from "../errors";
import type { ExpenseReader, Unsubscribe } from "../repositories";

export function useExpenseTotalSpending(
  repository: ExpenseReader,
  dateRange: ExpenseDateRange,
) {
  const [totalSpending, setTotalSpending] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<ExpenseRepositoryError | null>(
    null,
  );

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(null);

    async function loadTotalSpending() {
      try {
        const total = await repository.getTotalSpendingByDateRange(dateRange);

        if (!active) return;

        setTotalSpending(total);
      } catch (error) {
        if (!active) return;

        if (isExpenseRepositoryError(error)) {
          setLoadError(error);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    loadTotalSpending();

    return () => {
      active = false;
    };
  }, [repository, dateRange]);

  async function refetch() {
    setIsLoading(true);
    setLoadError(null);

    try {
      const total = await repository.getTotalSpendingByDateRange(dateRange);
      setTotalSpending(total);
    } catch (error) {
      if (isExpenseRepositoryError(error)) {
        setLoadError(error);
      }
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    let unsubscribe: Unsubscribe | undefined;

    try {
      unsubscribe = repository.watchTotalSpendingByDateRange(
        dateRange,
        setTotalSpending,
      );
    } catch (error) {
      if (isExpenseRepositoryError(error)) {
        setLoadError(error);
      }
    }

    return () => unsubscribe?.();
  }, [repository, dateRange]);

  return {
    totalSpending,
    refetch,
    loadError,
    isLoading,
  };
}
