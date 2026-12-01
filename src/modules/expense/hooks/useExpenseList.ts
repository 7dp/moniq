import { useEffect, useRef, useState } from "react";
import type { Expense } from "../db";
import type { ExpenseDateRange } from "../domain";
import {
  isExpenseRepositoryError,
  type ExpenseRepositoryError,
} from "../errors";
import type { ExpenseReader, Unsubscribe } from "../repositories";

export function useExpenseList(
  repository: ExpenseReader,
  dateRange: ExpenseDateRange,
) {
  const [visibleExpenses, setVisibleExpenses] = useState<Expense[]>([]);
  const [allMonthExpenses, setAllMonthExpenses] = useState<Expense[]>([]);

  const [loadError, setLoadError] = useState<ExpenseRepositoryError | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);

  const searchQueryRef = useRef("");
  const visibleRequestVersionRef = useRef(0);

  function startVisibleRequest(): number {
    visibleRequestVersionRef.current += 1;
    return visibleRequestVersionRef.current;
  }

  function canApplyVisibleResult(version: number, query: string): boolean {
    return (
      version === visibleRequestVersionRef.current &&
      query === searchQueryRef.current
    );
  }

  // Populate expenses
  useEffect(() => {
    let active = true;
    const requestVersion = startVisibleRequest();

    async function loadExpenses() {
      setIsLoading(true);
      setLoadError(null);

      try {
        const result = await repository.getExpensesByDateRange(dateRange);

        if (!active) return;

        setAllMonthExpenses(result);

        const activeQuery = searchQueryRef.current;

        if (!activeQuery) {
          setVisibleExpenses(result);
          return;
        }

        if (!canApplyVisibleResult(requestVersion, activeQuery)) {
          return;
        }

        const searchedExpenses = await repository.search(
          dateRange,
          activeQuery,
        );

        if (!active || !canApplyVisibleResult(requestVersion, activeQuery)) {
          return;
        }

        setVisibleExpenses(searchedExpenses);
      } catch (error) {
        if (!active || requestVersion !== visibleRequestVersionRef.current) {
          return;
        }

        if (isExpenseRepositoryError(error)) {
          setLoadError(error);
        }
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

  // Update expenses list and chart on expenses change
  useEffect(() => {
    let unsubscribe: Unsubscribe | undefined;

    try {
      unsubscribe = repository.watchExpensesByDateRange(
        dateRange,
        (nextExpenses) => {
          setAllMonthExpenses(nextExpenses);

          const activeQuery = searchQueryRef.current;
          const requestVersion = startVisibleRequest();

          if (!activeQuery) {
            setVisibleExpenses(nextExpenses);
          } else {
            void repository
              .search(dateRange, activeQuery)
              .then((searchedExpenses) => {
                if (!canApplyVisibleResult(requestVersion, activeQuery)) {
                  return;
                }

                setVisibleExpenses(searchedExpenses);
              })
              .catch((error) => {
                if (!canApplyVisibleResult(requestVersion, activeQuery)) {
                  return;
                }

                if (isExpenseRepositoryError(error)) {
                  setLoadError(error);
                }
              });
          }
        },
      );
    } catch (error) {
      if (isExpenseRepositoryError(error)) {
        setLoadError(error);
      }
    }

    return () => unsubscribe?.();
  }, [repository, dateRange]);

  async function refetch() {
    setIsLoading(true);
    setLoadError(null);

    const requestVersion = startVisibleRequest();

    try {
      const nextExpenses = await repository.getExpensesByDateRange(dateRange);

      if (requestVersion !== visibleRequestVersionRef.current) {
        return;
      }

      setAllMonthExpenses(nextExpenses);

      const activeQuery = searchQueryRef.current;

      if (!activeQuery) {
        setVisibleExpenses(nextExpenses);
        return;
      }

      const searchedExpenses = await repository.search(dateRange, activeQuery);

      if (!canApplyVisibleResult(requestVersion, activeQuery)) {
        return;
      }

      setVisibleExpenses(searchedExpenses);
    } catch (error) {
      if (!canApplyVisibleResult(requestVersion, searchQueryRef.current)) {
        return;
      }

      if (isExpenseRepositoryError(error)) {
        setLoadError(error);
      }
    } finally {
      if (requestVersion === visibleRequestVersionRef.current) {
        setIsLoading(false);
      }
    }
  }

  async function search(query: string) {
    const normalizedQuery = query.trim();

    searchQueryRef.current = normalizedQuery;
    const requestVersion = startVisibleRequest();
    setLoadError(null);

    if (!normalizedQuery) {
      setVisibleExpenses(allMonthExpenses);
      return;
    }

    try {
      const result = await repository.search(dateRange, normalizedQuery);

      if (!canApplyVisibleResult(requestVersion, normalizedQuery)) {
        return;
      }

      setVisibleExpenses(result);
    } catch (error) {
      if (!canApplyVisibleResult(requestVersion, normalizedQuery)) {
        return;
      }

      if (isExpenseRepositoryError(error)) {
        setLoadError(error);
      }
    }
  }

  return {
    allMonthExpenses,
    visibleExpenses,
    refetch,
    search,
    loadError,
    isLoading,
  };
}
