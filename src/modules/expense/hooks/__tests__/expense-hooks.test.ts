import { act, renderHook, waitFor } from "@testing-library/react-native";
import dayjs from "dayjs";
import type { Expense } from "../../domain";
import { ExpenseRepositoryError } from "../../errors";
import type { ExpenseReader, ExpenseWriter } from "../../repositories";
import { useExpenseActions } from "../useExpenseActions";
import { useExpenseDayDetails } from "../useExpenseDayDetails";
import { useExpenseList } from "../useExpenseList";
import { useExpenseTotalSpending } from "../useExpenseTotalSpending";

const range = { start: "2026-01-01", end: "2026-01-31" };
const coffee: Expense = {
  id: 1,
  name: "Kopi",
  amount: 25000,
  date: "2026-01-02",
  type: "expense",
  category: "Makan/minum",
  paymentMethod: "Cash",
};
const tea: Expense = { ...coffee, id: 2, name: "Teh" };

function reader() {
  let currentExpenses = [coffee, tea];
  let onExpensesChange: ((expenses: Expense[]) => void) | undefined;
  let onTotalChange: ((total: number) => void) | undefined;
  const unsubscribe = jest.fn();
  const repository = {
    getExpensesByDateRange: jest.fn(async () => currentExpenses),
    search: jest.fn(async (_range, query: string) =>
      currentExpenses.filter((expense) =>
        expense.name.toLowerCase().includes(query.toLowerCase()),
      ),
    ),
    getTotalSpendingByDateRange: jest.fn().mockResolvedValue(25000),
    watchExpensesByDateRange: jest.fn((_range, callback) => {
      onExpensesChange = callback;
      return unsubscribe;
    }),
    watchTotalSpendingByDateRange: jest.fn((_range, callback) => {
      onTotalChange = callback;
      return unsubscribe;
    }),
  } as unknown as jest.Mocked<ExpenseReader>;
  return {
    repository,
    unsubscribe,
    emitExpenses: (expenses: Expense[]) => {
      currentExpenses = expenses;
      onExpensesChange?.(expenses);
    },
    emitTotal: (total: number) => onTotalChange?.(total),
  };
}

describe("expense hooks", () => {
  it("keeps active search results filtered after a repository update and refetch", async () => {
    // Arrange
    const { repository, emitExpenses } = reader();
    const { result } = renderHook(() => useExpenseList(repository, range));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    // Act
    await act(async () => result.current.search("kopi"));
    const renamedCoffee = { ...coffee, name: "Minuman" };
    const newCoffee = { ...tea, id: 3, name: "Kopi Kintamani" };
    act(() => emitExpenses([renamedCoffee, tea, newCoffee]));
    await waitFor(() => expect(repository.search).toHaveBeenCalledTimes(2));
    await act(async () => result.current.refetch());
    // Assert
    expect(result.current.allMonthExpenses).toEqual([
      renamedCoffee,
      tea,
      newCoffee,
    ]);
    expect(result.current.visibleExpenses).toEqual([newCoffee]);
    expect(repository.search).toHaveBeenLastCalledWith(range, "kopi");
  });

  it("restores the full list when search is cleared", async () => {
    // Arrange
    const { repository } = reader();
    const { result } = renderHook(() => useExpenseList(repository, range));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    // Act
    await act(async () => result.current.search("kopi"));
    await act(async () => result.current.search(""));
    // Assert
    expect(result.current.visibleExpenses).toEqual([coffee, tea]);
  });

  it("ignores an old search response after the query is cleared", async () => {
    // Arrange
    const { repository } = reader();
    let resolveSearch!: (expenses: Expense[]) => void;
    repository.search.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveSearch = resolve;
        }),
    );
    const { result } = renderHook(() => useExpenseList(repository, range));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    // Act
    act(() => {
      void result.current.search("kopi");
    });
    await act(async () => result.current.search(""));
    await act(async () => resolveSearch([coffee]));
    // Assert
    expect(result.current.visibleExpenses).toEqual([coffee, tea]);
  });

  it("does not replace newer search results when an older query finishes last", async () => {
    // Arrange
    const { repository } = reader();
    let resolveCoffee!: (expenses: Expense[]) => void;
    repository.search.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveCoffee = resolve;
        }),
    );
    const { result } = renderHook(() => useExpenseList(repository, range));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    // Act
    act(() => {
      void result.current.search("kopi");
    });
    await act(async () => result.current.search("teh"));
    await act(async () => resolveCoffee([coffee]));

    // Assert
    expect(result.current.visibleExpenses).toEqual([tea]);
  });

  it("reports an initial load failure and recovers on retry", async () => {
    // Arrange
    const { repository } = reader();
    const error = new ExpenseRepositoryError("READ_FAILED", "database locked");
    repository.getExpensesByDateRange.mockRejectedValueOnce(error);
    const { result } = renderHook(() => useExpenseList(repository, range));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.loadError).toBe(error);

    // Act
    await act(async () => result.current.refetch());

    // Assert
    expect(result.current.loadError).toBeNull();
    expect(result.current.visibleExpenses).toEqual([coffee, tea]);
  });

  it("keeps the filtered list when search fails, then clears the error after a successful search", async () => {
    // Arrange
    const { repository } = reader();
    const error = new ExpenseRepositoryError("SEARCH_FAILED", "search failed");
    const { result } = renderHook(() => useExpenseList(repository, range));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await act(async () => result.current.search("kopi"));
    repository.search.mockRejectedValueOnce(error);

    // Act
    await act(async () => result.current.search("teh"));
    expect(result.current.loadError).toBe(error);
    expect(result.current.visibleExpenses).toEqual([coffee]);
    await act(async () => result.current.search("teh"));

    // Assert
    expect(result.current.loadError).toBeNull();
    expect(result.current.visibleExpenses).toEqual([tea]);
  });

  it("keeps active search results after refetch fails and recovers on retry", async () => {
    // Arrange
    const { repository } = reader();
    const error = new ExpenseRepositoryError("READ_FAILED", "database locked");
    const { result } = renderHook(() => useExpenseList(repository, range));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await act(async () => result.current.search("kopi"));
    repository.getExpensesByDateRange.mockRejectedValueOnce(error);

    // Act
    await act(async () => result.current.refetch());
    expect(result.current.loadError).toBe(error);
    expect(result.current.visibleExpenses).toEqual([coffee]);
    await act(async () => result.current.refetch());

    // Assert
    expect(result.current.loadError).toBeNull();
    expect(result.current.visibleExpenses).toEqual([coffee]);
    expect(repository.search).toHaveBeenLastCalledWith(range, "kopi");
  });

  it("applies total updates from the repository watcher and unsubscribes", async () => {
    // Arrange
    const { repository, emitTotal, unsubscribe } = reader();
    const { result, unmount } = renderHook(() =>
      useExpenseTotalSpending(repository, range),
    );
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    // Act
    act(() => emitTotal(50000));
    // Assert
    expect(result.current.totalSpending).toBe(50000);
    unmount();
    expect(unsubscribe).toHaveBeenCalled();
  });

  it("keeps the previous total after a failed refresh and updates it on retry", async () => {
    // Arrange
    const { repository } = reader();
    const error = new ExpenseRepositoryError("READ_FAILED", "database locked");
    const { result } = renderHook(() =>
      useExpenseTotalSpending(repository, range),
    );
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    repository.getTotalSpendingByDateRange
      .mockRejectedValueOnce(error)
      .mockResolvedValueOnce(50000);

    // Act
    await act(async () => result.current.refetch());
    expect(result.current.loadError).toBe(error);
    expect(result.current.totalSpending).toBe(25000);
    await act(async () => result.current.refetch());

    // Assert
    expect(result.current.loadError).toBeNull();
    expect(result.current.totalSpending).toBe(50000);
  });

  it("stores and rethrows a repository action error while clearing saving state", async () => {
    // Arrange
    const error = new ExpenseRepositoryError("CREATE_FAILED", "create failed");
    const repository = {
      create: jest.fn().mockRejectedValue(error),
      update: jest.fn(),
      remove: jest.fn(),
    } as unknown as ExpenseWriter;
    const { result } = renderHook(() => useExpenseActions(repository));
    // Act + Assert
    await act(async () => {
      await expect(result.current.create(coffee)).rejects.toBe(error);
    });
    expect(result.current.actionError).toBe(error);
    expect(result.current.isSaving).toBe(false);
  });

  it("loads day details initially and applies later repository changes", async () => {
    // Arrange
    const { repository, emitExpenses } = reader();
    const { result } = renderHook(() => useExpenseDayDetails(repository));
    // Act
    await act(async () => result.current.loadByDate(dayjs("2026-01-02")));
    act(() => emitExpenses([coffee]));
    // Assert
    expect(repository.getExpensesByDateRange).toHaveBeenCalledWith(
      expect.objectContaining({
        start: expect.any(String),
        end: expect.any(String),
      }),
    );
    expect(result.current.expenses).toEqual([coffee]);
    expect(result.current.isLoading).toBe(false);
  });

  it("reports a failed day-detail load and recovers when the day is opened again", async () => {
    // Arrange
    const { repository } = reader();
    const error = new ExpenseRepositoryError("READ_FAILED", "database locked");
    repository.getExpensesByDateRange.mockRejectedValueOnce(error);
    const { result } = renderHook(() => useExpenseDayDetails(repository));
    const date = dayjs("2026-01-02");

    // Act
    await act(async () => result.current.loadByDate(date));
    expect(result.current.loadError).toBe(error);
    await act(async () => result.current.loadByDate(date));

    // Assert
    expect(result.current.loadError).toBeNull();
    expect(result.current.expenses).toEqual([coffee, tea]);
  });
});
