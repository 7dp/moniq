import { act, renderHook, waitFor } from "@testing-library/react-native";
import dayjs from "dayjs";
import type { Expense } from "../../db";
import type { ExpenseRepository } from "../../repositories";
import { useExpenseList } from "../useExpenseList";

// This function is Factory pattern, fyi.
function createRepositoryMock(): jest.Mocked<ExpenseRepository> {
  return {
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    getTotalSpendingByDateRange: jest.fn(),
    getExpensesByDateRange: jest.fn(),
    search: jest.fn(),
    watchExpensesByDateRange: jest.fn((_range, _onChange) => jest.fn()),
    watchTotalSpendingByDateRange: jest.fn((_range, _onChange) => jest.fn()),
  };
}

describe("useExpenses", () => {
  let repository: jest.Mocked<ExpenseRepository>;

  let watchExpensesCallback: ((expenses: Expense[]) => void) | undefined;
  let watchTotalCallback: ((total: number) => void) | undefined;

  let unsubscribeExpenses: jest.Mock;
  let unsubscribeTotal: jest.Mock;

  const mockExpense: Expense = {
    id: 1,
    name: "Makan",
    amount: 20000,
    date: "2025-01-01T10:00:00.000Z",
    type: "expense",
    category: "Lainnya",
    paymentMethod: "Cash",
  };

  beforeEach(() => {
    repository = createRepositoryMock();

    unsubscribeExpenses = jest.fn();
    unsubscribeTotal = jest.fn();

    repository.watchExpensesByDateRange.mockImplementation(
      (_range, onChange) => {
        watchExpensesCallback = onChange;
        return unsubscribeExpenses;
      },
    );

    repository.watchTotalSpendingByDateRange.mockImplementation(
      (_range, onChange) => {
        watchTotalCallback = onChange;
        return unsubscribeTotal;
      },
    );

    jest.clearAllMocks();

    repository.getExpensesByDateRange.mockResolvedValue([mockExpense]);
    repository.getTotalSpendingByDateRange.mockResolvedValue(20000);
    repository.search.mockResolvedValue([mockExpense]);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("fetches expenses, chart data, and total spending on mount", async () => {
    const { result } = renderHook(() => useExpenseList(repository));

    await waitFor(() => {
      expect(result.current.visibleExpenses).toEqual([mockExpense]);
      expect(result.current.totalSpending).toBe(20000);
      expect(result.current.chartData.length).toBeGreaterThan(0);
    });

    expect(repository.getExpensesByDateRange).toHaveBeenCalledWith(
      result.current.dateRange,
    );

    expect(repository.watchExpensesByDateRange).toHaveBeenCalledWith(
      result.current.dateRange,
      expect.any(Function),
    );

    expect(repository.watchTotalSpendingByDateRange).toHaveBeenCalledWith(
      result.current.dateRange,
      expect.any(Function),
    );
  });

  it("updates expenses when the list reactive callback fires", async () => {
    const { result } = renderHook(() => useExpenseList(repository));

    await waitFor(() => {
      expect(result.current.visibleExpenses).toEqual([mockExpense]);
    });

    const updatedExpense = { ...mockExpense, id: 2, name: "Minum" };

    await act(async () => {
      watchExpensesCallback?.([updatedExpense]);
    });

    await waitFor(() => {
      expect(result.current.visibleExpenses).toEqual([updatedExpense]);
    });
  });

  it("builds chart data from loaded month expenses", async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2025-01-10T12:00:00.000Z"));

    const secondWeekExpense: Expense = {
      ...mockExpense,
      id: 2,
      amount: 15000,
      date: "2025-01-08T10:00:00.000Z",
    };

    (repository.getExpensesByDateRange as jest.Mock).mockResolvedValue([
      mockExpense,
      secondWeekExpense,
    ]);
    (repository.getTotalSpendingByDateRange as jest.Mock).mockResolvedValue(
      35000,
    );

    const { result } = renderHook(() => useExpenseList(repository));

    await waitFor(() => {
      expect(result.current.chartData).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ label: "1-7", value: 20000 }),
          expect.objectContaining({ label: "8-14", value: 15000 }),
        ]),
      );
      expect(result.current.totalSpending).toBe(35000);
    });

    expect(repository.getTotalSpendingByDateRange).toHaveBeenCalledTimes(1);
  });

  it("updates total spending when the total reactive callback fires", async () => {
    const { result } = renderHook(() => useExpenseList(repository));

    await waitFor(() => {
      expect(result.current.totalSpending).toBe(20000);
    });

    await act(async () => {
      watchTotalCallback?.(45000);
    });

    await waitFor(() => {
      expect(result.current.totalSpending).toBe(45000);
    });
  });

  it("delegates create, update, and remove to the repository", async () => {
    const { result } = renderHook(() => useExpenseList(repository));

    await act(async () => {
      await result.current.create(mockExpense);
      await result.current.update(mockExpense);
      await result.current.remove(mockExpense);
    });

    expect(repository.create).toHaveBeenCalledWith(mockExpense);
    expect(repository.update).toHaveBeenCalledWith(mockExpense);
    expect(repository.remove).toHaveBeenCalledWith(mockExpense);
  });

  it("refetches expenses for the current date range", async () => {
    const updatedExpense = { ...mockExpense, name: "Minum" };
    (repository.getExpensesByDateRange as jest.Mock)
      .mockResolvedValueOnce([mockExpense])
      .mockResolvedValueOnce([updatedExpense]);

    const { result } = renderHook(() => useExpenseList(repository));

    await waitFor(() => {
      expect(result.current.visibleExpenses).toEqual([mockExpense]);
    });

    await act(async () => {
      await result.current.refetch();
    });

    await waitFor(() => {
      expect(result.current.visibleExpenses).toEqual([updatedExpense]);
    });
  });

  it("loads expenses for a single day and subscribes to that day range", async () => {
    const { result } = renderHook(() => useExpenseList(repository));

    await act(async () => {
      await result.current.getExpensesByASingleDay("2025-01-01T10:00:00.000Z");
    });

    await waitFor(() => {
      expect(result.current.expensesByASingleDay).toEqual([mockExpense]);
    });

    const lastRange = (
      repository.getExpensesByDateRange as jest.Mock
    ).mock.calls.at(-1)?.[0];
    expect(dayjs(lastRange.start).format("YYYY-MM-DD")).toBe("2025-01-01");
    expect(dayjs(lastRange.end).format("YYYY-MM-DD")).toBe("2025-01-01");

    expect(repository.watchExpensesByDateRange).toHaveBeenCalledWith(
      {
        start: lastRange.start,
        end: lastRange.end,
      },
      expect.any(Function),
    );
  });

  it("searches within the current date range and stores the results", async () => {
    const searchedExpense = { ...mockExpense, name: "Kopi" };
    repository.search.mockResolvedValue([searchedExpense]);

    const { result } = renderHook(() => useExpenseList(repository));

    await act(async () => {
      await result.current.search("kopi");
    });

    expect(repository.search).toHaveBeenCalledWith(
      result.current.dateRange,
      "kopi",
    );
    expect(result.current.visibleExpenses).toEqual([searchedExpense]);
  });
});
