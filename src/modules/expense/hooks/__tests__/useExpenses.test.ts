import { db, Expense, ExpenseRepository } from "@/app/db";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { useExpenses } from "../useExpenses";

jest.mock("@/app/db");

describe("useExpenses", () => {
  it("should fetches expenses on mount", async () => {
    const mockExpense: Expense = {
      id: 1,
      name: "Makan",
      amount: 20000,
      date: "2025-01-01",
      type: "expense",
      category: "Lainnya",
      paymentMethod: "Cash",
    };

    (ExpenseRepository.getAll as jest.Mock).mockResolvedValue([mockExpense]);

    const { result } = renderHook(() => useExpenses());

    await waitFor(() => {
      expect(result.current.expenses).toEqual([mockExpense]);
    });
  });

  it("should update expenses when `reactiveExecute` callback is fired", async () => {
    const mockExpense: Expense = {
      id: 1,
      name: "Makan",
      amount: 20000,
      date: "2025-01-01",
      type: "expense",
      category: "Lainnya",
      paymentMethod: "Cash",
    };
    let capturedCallback: any = null;

    // override only THIS test's implementation,
    // without touching the global mock structure
    (db.reactiveExecute as jest.Mock).mockImplementation(({ callback }) => {
      capturedCallback = callback;
      return jest.fn(); // unsubscribe
    });

    const { result } = renderHook(() => useExpenses());

    // pastikan callback ketangkep
    expect(capturedCallback).toBeInstanceOf(Function);

    const mockResult = {
      rows: [mockExpense],
    };

    // trigger callback secara manual
    await act(async () => {
      capturedCallback(mockResult);
    });

    expect(result.current.expenses).toEqual(mockResult.rows);
  });

  it("should call `ExpenseRepository.create`", async () => {
    const mockExpense: Expense = {
      id: 1,
      name: "Makan",
      amount: 20000,
      date: "2025-01-01",
      type: "expense",
      category: "Lainnya",
      paymentMethod: "Cash",
    };

    const { result } = renderHook(() => useExpenses());
    await act(async () => {
      await result.current.create(mockExpense);
    });

    expect(ExpenseRepository.create).toHaveBeenCalledWith(mockExpense);
  });

  it("should call `ExpenseRepository.update`", async () => {
    const mockExpense: Expense = {
      id: 1,
      name: "Makan",
      amount: 20000,
      date: "2025-01-01",
      type: "expense",
      category: "Lainnya",
      paymentMethod: "Cash",
    };

    const { result } = renderHook(() => useExpenses());
    await act(async () => {
      await result.current.update(mockExpense);
    });

    expect(ExpenseRepository.update).toHaveBeenCalledWith(mockExpense);
  });

  it("should call `ExpenseRepository.remove`", async () => {
    const mockExpense: Expense = {
      id: 1,
      name: "Makan",
      amount: 20000,
      date: "2025-01-01",
      type: "expense",
      category: "Lainnya",
      paymentMethod: "Cash",
    };

    const { result } = renderHook(() => useExpenses());
    await act(async () => {
      await result.current.remove(mockExpense);
    });

    expect(ExpenseRepository.remove).toHaveBeenCalledWith(mockExpense);
  });

  it("should call `ExpenseRepository.getAll` on refetch", async () => {
    const mockExpense: Expense = {
      id: 1,
      name: "Makan",
      amount: 20000,
      date: "2025-01-01",
      type: "expense",
      category: "Lainnya",
      paymentMethod: "Cash",
    };

    (ExpenseRepository.getAll as jest.Mock).mockResolvedValue([mockExpense]);

    const { result } = renderHook(() => useExpenses());

    await waitFor(() => {
      expect(result.current.expenses).toEqual([mockExpense]);
    });

    (ExpenseRepository.getAll as jest.Mock).mockClear();

    const updatedMockExpense: Expense = { ...mockExpense, name: "Minum" };

    (ExpenseRepository.getAll as jest.Mock).mockResolvedValue([
      updatedMockExpense,
    ]);

    await act(async () => {
      await result.current.refetch();
    });

    expect(ExpenseRepository.getAll).toHaveBeenCalledTimes(1);
    expect(result.current.expenses).toEqual([updatedMockExpense]);
  });
});
