import type { Feedback } from "@/app/feedback";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { Alert } from "react-native";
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

function setup() {
  let expenses = [coffee];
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
    getTotalSpendingByDateRange: jest.fn().mockResolvedValue(25000),
    search: jest.fn().mockResolvedValue([]),
    watchExpensesByDateRange: jest.fn(
      (_range: ExpenseDateRange, callback: (items: Expense[]) => void) => {
        onExpensesChange = callback;
        return () => {
          onExpensesChange = undefined;
        };
      },
    ),
    watchTotalSpendingByDateRange: jest.fn(() => jest.fn()),
  } as unknown as jest.Mocked<ExpenseRepository>;
  const feedback: Feedback = {
    haptic: jest.fn().mockResolvedValue(undefined),
    showError: jest.fn(),
  };
  const hook = renderHook(() => useExpenseListViewModel(repository, feedback));
  return { ...hook, repository, feedback };
}

describe("expense list actions", () => {
  it("updates the selected expense with edited form values", async () => {
    // Arrange
    const { result, repository } = setup();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    act(() => result.current.handleItemPress(coffee));
    act(() => {
      result.current.form.setValue("name", "Kopi susu");
      result.current.form.setValue("amount", "30");
    });

    // Act
    await act(async () => result.current.handleSaveExpense());

    // Assert
    expect(repository.update).toHaveBeenCalledWith(
      expect.objectContaining({
        id: coffee.id,
        name: "Kopi susu",
        amount: 30000,
      }),
    );
    expect(repository.create).not.toHaveBeenCalled();
    expect(result.current.mainSheetIndex).toBe(0);
    expect(
      result.current.groupedExpenses.some(
        (row) => row.type === "item" && row.data.name === "Kopi susu",
      ),
    ).toBe(true);
  });

  it("keeps the editor open with the user's changes when update fails", async () => {
    // Arrange
    const { result, repository } = setup();
    const error = new ExpenseRepositoryError(
      "UPDATE_FAILED",
      "database locked",
    );
    repository.update.mockRejectedValueOnce(error);
    act(() => result.current.handleItemPress(coffee));
    act(() => result.current.form.setValue("name", "Kopi susu"));

    // Act
    await act(async () => result.current.handleSaveExpense());

    // Assert
    expect(result.current.actionError).toBe(error);
    expect(result.current.mainSheetIndex).toBe(1);
    expect(result.current.form.getValues("name")).toBe("Kopi susu");
  });

  it("deletes only after the destructive confirmation is pressed", async () => {
    // Arrange
    const { result, repository } = setup();
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    try {
      // Act
      await act(async () => result.current.handleItemLongPress(coffee));
      expect(repository.remove).not.toHaveBeenCalled();
      const buttons = alert.mock.calls.at(-1)?.[2];
      const confirm = buttons?.find((button) => button.text === "hapus");
      await act(async () => {
        await confirm?.onPress?.();
      });

      // Assert
      expect(repository.remove).toHaveBeenCalledWith(coffee);
      expect(repository.remove).toHaveBeenCalledTimes(1);
      expect(
        result.current.groupedExpenses.some(
          (row) => row.type === "item" && row.data.id === coffee.id,
        ),
      ).toBe(false);
    } finally {
      alert.mockRestore();
    }
  });

  it("reports a failed delete without removing the expense from the list", async () => {
    // Arrange
    const { result, repository } = setup();
    const error = new ExpenseRepositoryError(
      "REMOVE_FAILED",
      "database locked",
    );
    repository.remove.mockRejectedValueOnce(error);
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    try {
      await waitFor(() => expect(result.current.isLoading).toBe(false));

      // Act
      await act(async () => result.current.handleItemLongPress(coffee));
      const confirm = alert.mock.calls
        .at(-1)?.[2]
        ?.find((button) => button.text === "hapus");
      await act(async () => {
        await confirm?.onPress?.();
      });

      // Assert
      expect(result.current.actionError).toBe(error);
      expect(
        result.current.groupedExpenses.some(
          (row) => row.type === "item" && row.data.id === coffee.id,
        ),
      ).toBe(true);
    } finally {
      alert.mockRestore();
    }
  });
});
