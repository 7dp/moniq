import dayjs from "dayjs";
import type { Expense } from "../expense";
import { calculateExpenseChartPoints } from "../expense-chart.calculations";
import {
  InvalidExpenseAmountError,
  parseExpenseFormAmount,
  toNewExpense,
  toUpdatedExpense,
} from "../expense-input.mappers";
import {
  calculateAvgDailyAmount,
  calculateTodayAmount,
} from "../expense-list.calculations";
import { selectExpenseList } from "../expense-list.selectors";

const expense = (id: number, date: string, amount: number): Expense => ({
  id,
  name: `Expense ${id}`,
  date,
  amount,
  type: "expense",
  category: "Lainnya",
  paymentMethod: "Cash",
});

describe("expense domain", () => {
  it("rejects names longer than 50 characters in creation and editing", () => {
    const values = { name: "a".repeat(51), amount: "1000", date: "2026-01-01" };
    expect(() => toNewExpense(values, false)).toThrow("1-50 karakter");
    expect(() =>
      toUpdatedExpense(expense(1, values.date, 1000), values, false),
    ).toThrow("1-50 karakter");
  });
  it("calculates today's amount only for the current month", () => {
    // Arrange
    const now = dayjs("2026-01-15T12:00:00");
    const expenses = [
      expense(1, "2026-01-15T09:00:00", 200),
      expense(2, "2026-01-14T09:00:00", 100),
    ];
    // Act
    const current = calculateTodayAmount(expenses, now.startOf("month"), now);
    const previous = calculateTodayAmount(
      expenses,
      now.subtract(1, "month").startOf("month"),
      now,
    );
    // Assert
    expect(current).toBe(200);
    expect(previous).toBe(0);
  });

  it("averages spending over elapsed days for the current month and all days for past months", () => {
    // Arrange
    const now = dayjs("2026-02-10");
    // Act
    const current = calculateAvgDailyAmount(now.startOf("month"), 1000, now);
    const past = calculateAvgDailyAmount(dayjs("2026-01-01"), 3100, now);
    // Assert
    expect(current).toBe(100);
    expect(past).toBe(100);
  });

  it("groups expenses by day in newest-first order and reports sticky headers", () => {
    // Arrange
    const expenses = [
      expense(1, "2026-01-01T09:00:00", 100),
      expense(2, "2026-01-02T09:00:00", 200),
      expense(3, "2026-01-02T10:00:00", 300),
    ];
    // Act
    const result = selectExpenseList(expenses);
    // Assert
    expect(result.stickyIndices).toEqual([0, 3]);
    expect(result.groupedExpenses.map((row) => row.id)).toEqual([
      expect.stringContaining("header-"),
      "expense-3",
      "expense-2",
      expect.stringContaining("header-"),
      "expense-1",
    ]);
    expect(result.groupedExpenses[0]).toMatchObject({
      type: "header",
      totalAmount: 500,
    });
  });

  it("builds weekly chart totals and marks the current week", () => {
    // Arrange
    const now = dayjs("2026-01-10");
    // Act
    const points = calculateExpenseChartPoints(
      [expense(1, "2026-01-02", 100), expense(2, "2026-01-10", 200)],
      now.startOf("month"),
      now.endOf("month"),
      now,
    );
    // Assert
    expect(points.slice(0, 2)).toEqual([
      { label: "1-7", value: 100, isCurrentWeek: false },
      { label: "8-14", value: 200, isCurrentWeek: true },
    ]);
  });

  it("parses rupiah and thousand-unit amounts and rejects invalid input", () => {
    // Arrange
    const raw = "25.000";
    // Act
    const rupiah = parseExpenseFormAmount(raw, false);
    const thousands = parseExpenseFormAmount("25,5", true);
    const invalid = parseExpenseFormAmount("abc", false);
    // Assert
    expect(rupiah).toBe(25000);
    expect(thousands).toBe(25500);
    expect(invalid).toBeNull();
  });

  it("creates and updates expenses while preserving unchanged domain fields", () => {
    // Arrange
    const values = { name: "  Kopi  ", amount: "25.000", date: "2026-01-02" };
    const original = expense(7, "2026-01-01", 10000);
    // Act
    const created = toNewExpense(values, false);
    const updated = toUpdatedExpense(original, values, false);
    // Assert
    expect(created).toMatchObject({
      name: "Kopi",
      amount: 25000,
      paymentMethod: "Cash",
    });
    expect(updated).toEqual({
      ...original,
      name: "Kopi",
      amount: 25000,
      date: "2026-01-02",
    });
    expect(() => toNewExpense({ ...values, amount: "bad" }, false)).toThrow(
      InvalidExpenseAmountError,
    );
  });
});
