import type { Feedback } from "@/core/feedback";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import dayjs from "dayjs";
import type { Expense, ExpenseDateRange } from "../../../domain";
import { ExpenseRepositoryError } from "../../../errors";
import type { ExpenseRepository } from "../../../repositories";
import { useExpenseListViewModel } from "../expense-list.view-model";

const coffee: Expense = {
  id: 1,
  name: "Kopi",
  amount: 25000,
  date: "2026-12-02T10:00:00.000Z",
  type: "expense",
  category: "Makan/minum",
  paymentMethod: "Cash",
};

function setup(initialExpenses: Expense[] = [coffee]) {
  let expenses = initialExpenses;
  let onExpensesChange: ((items: Expense[]) => void) | undefined;
  const repository = {
    create: jest.fn().mockResolvedValue(undefined),
    update: jest.fn(async (item: Expense) => {
      expenses = expenses.map((existing) =>
        existing.id === item.id ? item : existing,
      );
      onExpensesChange?.(expenses);
    }),
    remove: jest.fn(async (item: Expense) => {
      expenses = expenses.filter((existing) => existing.id !== item.id);
      onExpensesChange?.(expenses);
    }),
    getExpensesByDateRange: jest.fn(async () => expenses),
    search: jest.fn(async (_range: ExpenseDateRange, query: string) =>
      expenses.filter((expense) =>
        expense.name.toLowerCase().includes(query.toLowerCase()),
      ),
    ),
    watchExpensesByDateRange: jest.fn(
      (_range: ExpenseDateRange, callback: (items: Expense[]) => void) => {
        onExpensesChange = callback;
        return () => {
          onExpensesChange = undefined;
        };
      },
    ),
  } as unknown as jest.Mocked<ExpenseRepository>;
  const feedback: Feedback = {
    haptic: jest.fn().mockResolvedValue(undefined),
    showError: jest.fn(),
  };
  const hook = renderHook(() => useExpenseListViewModel(repository, feedback));
  return { ...hook, repository, feedback };
}

describe("expense list view model", () => {
  it("keeps dashboard metrics on the full month while search filters the list", async () => {
    // Arrange
    const now = dayjs("2026-01-15T12:00:00");
    jest.useFakeTimers({ now: now.toDate() });
    const todayExpense = {
      ...coffee,
      name: "Kopi",
      amount: 20000,
      date: now.toISOString(),
    };
    const otherExpense = {
      ...coffee,
      id: 2,
      name: "Teh",
      amount: 10000,
      date: now.subtract(1, "day").toISOString(),
    };
    const { result, unmount } = setup([todayExpense, otherExpense]);
    try {
      await act(async () => {});
      expect(result.current.list.isLoading).toBe(false);
      const dashboardBeforeSearch = {
        stats: result.current.dashboard.stats,
        chart: result.current.dashboard.chartPoints.map(({ label, value }) => ({
          label,
          value,
        })),
      };
      expect(dashboardBeforeSearch.stats).toEqual({
        todayAmount: 20000,
        monthAmount: 30000,
        avgDailyAmount: 30000 / now.date(),
      });
      expect(
        dashboardBeforeSearch.chart.reduce(
          (total, point) => total + point.value,
          0,
        ),
      ).toBe(30000);

      // Act
      act(() => result.current.search.setQuery("teh"));

      // Assert
      await waitFor(() =>
        expect(
          result.current.list.groupedExpenses.filter(
            (row) => row.type === "item",
          ),
        ).toEqual([expect.objectContaining({ data: otherExpense })]),
      );
      expect(result.current.dashboard.stats).toEqual(
        dashboardBeforeSearch.stats,
      );
      expect(
        result.current.dashboard.chartPoints.map(({ label, value }) => ({
          label,
          value,
        })),
      ).toEqual(dashboardBeforeSearch.chart);
    } finally {
      unmount();
      jest.useRealTimers();
    }
  });

  it("recomputes date-relative dashboard metrics on the next render after the calendar day changes", async () => {
    // Arrange
    const initialNow = dayjs("2026-01-15T12:00:00");
    jest.useFakeTimers({ now: initialNow.toDate() });
    const { result, unmount } = setup([
      { ...coffee, amount: 20000, date: initialNow.toISOString() },
      {
        ...coffee,
        id: 2,
        name: "Teh",
        amount: 10000,
        date: initialNow.subtract(1, "day").toISOString(),
      },
    ]);
    try {
      await act(async () => {});
      expect(result.current.dashboard.stats.todayAmount).toBe(20000);

      // Act
      jest.setSystemTime(initialNow.add(1, "day").toDate());
      act(() => result.current.search.setQuery("teh"));

      // Assert
      expect(result.current.dashboard.stats.todayAmount).toBe(0);
      expect(result.current.dashboard.stats.avgDailyAmount).toBe(30000 / 16);
      expect(result.current.dashboard.stats.monthAmount).toBe(30000);
    } finally {
      unmount();
      jest.useRealTimers();
    }
  });

  it("updates the selected expense with edited form values", async () => {
    // Arrange
    const { result, repository } = setup();
    await waitFor(() => expect(result.current.list.isLoading).toBe(false));
    act(() => result.current.editor.editItem(coffee));
    act(() => {
      result.current.editor.form.setValue("name", "Kopi susu");
      result.current.editor.form.setValue("amount", "30");
    });

    // Act
    await act(async () => result.current.editor.saveExpense());

    // Assert
    expect(repository.update).toHaveBeenCalledWith(
      expect.objectContaining({
        id: coffee.id,
        name: "Kopi susu",
        amount: 30000,
      }),
    );
    expect(repository.create).not.toHaveBeenCalled();
    expect(
      result.current.list.groupedExpenses.some(
        (row) => row.type === "item" && row.data.name === "Kopi susu",
      ),
    ).toBe(true);
  });

  it("keeps the user's editor values when update fails", async () => {
    // Arrange
    const { result, repository } = setup();
    const error = new ExpenseRepositoryError(
      "UPDATE_FAILED",
      "database locked",
    );
    repository.update.mockRejectedValueOnce(error);
    act(() => result.current.editor.editItem(coffee));
    act(() => result.current.editor.form.setValue("name", "Kopi susu"));

    // Act
    await act(async () => {
      await expect(result.current.editor.saveExpense()).rejects.toBe(error);
    });

    // Assert
    expect(result.current.actionError).toBe(error);
    expect(result.current.editor.form.getValues("name")).toBe("Kopi susu");
  });

  it("removes an expense through the repository and updates the list", async () => {
    // Arrange
    const { result, repository } = setup();
    await waitFor(() => expect(result.current.list.isLoading).toBe(false));

    // Act
    await act(async () => result.current.removeItem(coffee));

    // Assert
    expect(repository.remove).toHaveBeenCalledWith(coffee);
    expect(
      result.current.list.groupedExpenses.some(
        (row) => row.type === "item" && row.data.id === coffee.id,
      ),
    ).toBe(false);
  });

  it("reports a failed delete without removing the expense from the list", async () => {
    // Arrange
    const { result, repository } = setup();
    const error = new ExpenseRepositoryError(
      "REMOVE_FAILED",
      "database locked",
    );
    repository.remove.mockRejectedValueOnce(error);
    await waitFor(() => expect(result.current.list.isLoading).toBe(false));

    // Act
    await act(async () => result.current.removeItem(coffee));

    // Assert
    expect(result.current.actionError).toBe(error);
    expect(
      result.current.list.groupedExpenses.some(
        (row) => row.type === "item" && row.data.id === coffee.id,
      ),
    ).toBe(true);
  });
});
