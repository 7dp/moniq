import React from "react";
import { render, waitFor } from "@testing-library/react-native";
import { Expense } from "../../../db";
import { ExpenseListView } from "../expense-list.view";

const mockUseExpenses = jest.fn();

jest.mock("../../../hooks", () => ({
  useExpenses: () => mockUseExpenses(),
}));

jest.mock("@/app/navigator", () => ({
  useNavigation: () => ({
    navigate: jest.fn(),
    setOptions: jest.fn(),
  }),
}));

describe("ExpenseListView", () => {
  const expenses: Expense[] = [
    {
      id: 1,
      name: "Kopi",
      amount: 10000,
      date: "2026-07-06T09:00:00.000",
      type: "expense",
      category: "Lainnya",
      paymentMethod: "Cash",
    },
    {
      id: 2,
      name: "Makan siang",
      amount: 20000,
      date: "2026-07-06T12:00:00.000",
      type: "expense",
      category: "Lainnya",
      paymentMethod: "Cash",
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseExpenses.mockReturnValue({
      chartData: [{ label: "1-7", value: 30000 }],
      create: jest.fn(),
      dateRange: {
        start: "2026-07-01T00:00:00.000",
        end: "2026-07-31T23:59:59.999",
      },
      expenses,
      expensesByASingleDay: [],
      getExpensesByASingleDay: jest.fn(),
      refetch: jest.fn(),
      remove: jest.fn(),
      search: jest.fn(),
      setDateRange: jest.fn(),
      totalSpending: 30000,
      update: jest.fn(),
    });
  });

  it("renders monthly summary, grouped expenses, and search affordance", async () => {
    const { getAllByText, getByPlaceholderText, getByText } = render(
      <ExpenseListView />
    );

    await waitFor(() => {
      expect(getByText("Kopi")).toBeTruthy();
      expect(getByText("Makan siang")).toBeTruthy();
      expect(getByText(/^Rp\s30\.000 total$/)).toBeTruthy();
      expect(getByText("total expense")).toBeTruthy();
      expect(getByText(/^Rp\s30\.000$/)).toBeTruthy();
      expect(getAllByText("search").length).toBeGreaterThan(0);
      expect(getByPlaceholderText("Search item")).toBeTruthy();
    });
  });
});
