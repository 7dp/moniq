import { db } from "@/app/db";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import dayjs from "dayjs";
import { Expense } from "../../db";
import { ExpenseRepository } from "../../repositories";
import { useExpenses } from "../useExpenses";

jest.mock("@/app/db", () => ({
  db: {
    reactiveExecute: jest.fn(() => jest.fn()),
  },
}));

jest.mock("../../repositories", () => ({
  ExpenseRepository: {
    create: jest.fn(),
    getExpensesByDateRange: jest.fn(),
    getTotalSpendingByDateRange: jest.fn(),
    remove: jest.fn(),
    search: jest.fn(),
    update: jest.fn(),
  },
}));

describe("useExpenses", () => {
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
    jest.clearAllMocks();
    (db.reactiveExecute as jest.Mock).mockReturnValue(jest.fn());
    (ExpenseRepository.getExpensesByDateRange as jest.Mock).mockResolvedValue([
      mockExpense,
    ]);
    (ExpenseRepository.getTotalSpendingByDateRange as jest.Mock).mockResolvedValue(
      20000
    );
    (ExpenseRepository.search as jest.Mock).mockResolvedValue([mockExpense]);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("fetches expenses, chart data, and total spending on mount", async () => {
    const { result } = renderHook(() => useExpenses());

    await waitFor(() => {
      expect(result.current.expenses).toEqual([mockExpense]);
      expect(result.current.totalSpending).toBe(20000);
      expect(result.current.chartData.length).toBeGreaterThan(0);
    });

    expect(ExpenseRepository.getExpensesByDateRange).toHaveBeenCalledWith(
      result.current.dateRange
    );
    expect(db.reactiveExecute).toHaveBeenCalledTimes(2);
  });

  it("updates expenses when the list reactive callback fires", async () => {
    let capturedCallback: ((result: { rows: Expense[] }) => void) | null = null;

    (db.reactiveExecute as jest.Mock).mockImplementation(({ callback }) => {
      if (!capturedCallback) {
        capturedCallback = callback;
      }
      return jest.fn();
    });

    const { result } = renderHook(() => useExpenses());
    const updatedExpense = { ...mockExpense, id: 2, name: "Minum" };

    await waitFor(() => {
      expect(result.current.expenses).toEqual([mockExpense]);
    });

    await act(async () => {
      capturedCallback?.({ rows: [updatedExpense] });
    });

    await waitFor(() => {
      expect(result.current.expenses).toEqual([updatedExpense]);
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

    (ExpenseRepository.getExpensesByDateRange as jest.Mock).mockResolvedValue([
      mockExpense,
      secondWeekExpense,
    ]);
    (ExpenseRepository.getTotalSpendingByDateRange as jest.Mock).mockResolvedValue(
      35000
    );

    const { result } = renderHook(() => useExpenses());

    await waitFor(() => {
      expect(result.current.chartData).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ label: "1-7", value: 20000 }),
          expect.objectContaining({ label: "8-14", value: 15000 }),
        ])
      );
      expect(result.current.totalSpending).toBe(35000);
    });

    expect(ExpenseRepository.getTotalSpendingByDateRange).toHaveBeenCalledTimes(
      1
    );
  });

  it("updates total spending when the total reactive callback fires", async () => {
    let totalCallback: ((result: { rows: Array<{ total: number }> }) => void) |
      null = null;

    (db.reactiveExecute as jest.Mock).mockImplementation(({ callback }) => {
      totalCallback = callback;
      return jest.fn();
    });

    const { result } = renderHook(() => useExpenses());

    await waitFor(() => {
      expect(result.current.totalSpending).toBe(20000);
    });

    await act(async () => {
      totalCallback?.({ rows: [{ total: 45000 }] });
    });

    await waitFor(() => {
      expect(result.current.totalSpending).toBe(45000);
    });
  });

  it("delegates create, update, and remove to the repository", async () => {
    const { result } = renderHook(() => useExpenses());

    await act(async () => {
      await result.current.create(mockExpense);
      await result.current.update(mockExpense);
      await result.current.remove(mockExpense);
    });

    expect(ExpenseRepository.create).toHaveBeenCalledWith(mockExpense);
    expect(ExpenseRepository.update).toHaveBeenCalledWith(mockExpense);
    expect(ExpenseRepository.remove).toHaveBeenCalledWith(mockExpense);
  });

  it("refetches expenses for the current date range", async () => {
    const updatedExpense = { ...mockExpense, name: "Minum" };
    (ExpenseRepository.getExpensesByDateRange as jest.Mock)
      .mockResolvedValueOnce([mockExpense])
      .mockResolvedValueOnce([updatedExpense]);

    const { result } = renderHook(() => useExpenses());

    await waitFor(() => {
      expect(result.current.expenses).toEqual([mockExpense]);
    });

    await act(async () => {
      await result.current.refetch();
    });

    await waitFor(() => {
      expect(result.current.expenses).toEqual([updatedExpense]);
    });
  });

  it("loads expenses for a single day and subscribes to that day range", async () => {
    const { result } = renderHook(() => useExpenses());

    await act(async () => {
      await result.current.getExpensesByASingleDay(
        "2025-01-01T10:00:00.000Z"
      );
    });

    await waitFor(() => {
      expect(result.current.expensesByASingleDay).toEqual([mockExpense]);
    });

    const lastRange =
      (ExpenseRepository.getExpensesByDateRange as jest.Mock).mock.calls.at(-1)
        ?.[0];
    expect(dayjs(lastRange.start).format("YYYY-MM-DD")).toBe("2025-01-01");
    expect(dayjs(lastRange.end).format("YYYY-MM-DD")).toBe("2025-01-01");

    const daySubscription = (db.reactiveExecute as jest.Mock).mock.calls.find(
      ([call]) => call.arguments?.[0] === lastRange.start
    )?.[0];
    expect(daySubscription).toEqual(
      expect.objectContaining({
        arguments: [lastRange.start, lastRange.end],
      })
    );
  });

  it("searches within the current date range and stores the results", async () => {
    const searchedExpense = { ...mockExpense, name: "Kopi" };
    (ExpenseRepository.search as jest.Mock).mockResolvedValue([searchedExpense]);

    const { result } = renderHook(() => useExpenses());

    await act(async () => {
      await result.current.search("kopi");
    });

    expect(ExpenseRepository.search).toHaveBeenCalledWith(
      result.current.dateRange,
      "kopi"
    );
    expect(result.current.expenses).toEqual([searchedExpense]);
  });
});
