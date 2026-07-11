import dayjs from "dayjs";
import * as Haptics from "expo-haptics";
import { Alert, BackHandler, Keyboard } from "react-native";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { Expense } from "../../../db";
import { useExpenseListViewModel } from "../expense-list.view-model";

const mockUseExpenses = jest.fn();

jest.mock("../../../hooks", () => ({
  useExpenses: () => mockUseExpenses(),
}));

describe("useExpenseListViewModel", () => {
  const julyRange = {
    start: "2026-07-01T00:00:00.000",
    end: "2026-07-31T23:59:59.999",
  };

  const expenseA: Expense = {
    id: 1,
    name: "Sarapan",
    amount: 5000,
    date: "2026-07-05T08:00:00.000",
    type: "expense",
    category: "Lainnya",
    paymentMethod: "Cash",
  };

  const expenseB: Expense = {
    id: 2,
    name: "Kopi",
    amount: 10000,
    date: "2026-07-06T09:00:00.000",
    type: "expense",
    category: "Lainnya",
    paymentMethod: "Cash",
  };

  const expenseC: Expense = {
    id: 3,
    name: "Makan siang",
    amount: 20000,
    date: "2026-07-06T12:00:00.000",
    type: "expense",
    category: "Lainnya",
    paymentMethod: "Cash",
  };

  function createExpensesApi(overrides = {}) {
    return {
      chartData: [],
      create: jest.fn().mockResolvedValue(undefined),
      dateRange: julyRange,
      expenses: [],
      expensesByASingleDay: [],
      getExpensesByASingleDay: jest.fn().mockResolvedValue(undefined),
      refetch: jest.fn().mockResolvedValue(undefined),
      remove: jest.fn().mockResolvedValue(undefined),
      search: jest.fn().mockResolvedValue(undefined),
      setDateRange: jest.fn(),
      totalSpending: 0,
      update: jest.fn().mockResolvedValue(undefined),
      ...overrides,
    };
  }

  let expensesApi: ReturnType<typeof createExpensesApi>;

  beforeEach(() => {
    jest.clearAllMocks();
    expensesApi = createExpensesApi();
    mockUseExpenses.mockReturnValue(expensesApi);

    jest
      .spyOn(BackHandler, "addEventListener")
      .mockReturnValue({ remove: jest.fn() } as any);
    jest
      .spyOn(Keyboard, "addListener")
      .mockReturnValue({ remove: jest.fn() } as any);

    (Keyboard as any).isVisible = jest.fn(() => false);
    jest.spyOn(Keyboard, "dismiss").mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("groups expenses by day with headers and sticky indices", () => {
    expensesApi = createExpensesApi({
      expenses: [expenseA, expenseB, expenseC],
    });
    mockUseExpenses.mockReturnValue(expensesApi);

    const { result } = renderHook(() => useExpenseListViewModel());

    expect(result.current.stickyIndices).toEqual([0, 3]);
    expect(result.current.groupedExpenses[0]).toMatchObject({
      type: "header",
      totalAmount: 30000,
    });
    expect(result.current.groupedExpenses[1]).toMatchObject({
      type: "item",
      data: expenseC,
      isFirst: true,
      isLast: false,
    });
    expect(result.current.groupedExpenses[2]).toMatchObject({
      type: "item",
      data: expenseB,
      isFirst: false,
      isLast: true,
    });
    expect(result.current.groupedExpenses[3]).toMatchObject({
      type: "header",
      totalAmount: 5000,
    });
  });

  it("creates a new expense from trimmed form values using the K unit by default", async () => {
    const { result } = renderHook(() => useExpenseListViewModel());

    act(() => {
      result.current.form.setValue("name", " Kopi susu ");
      result.current.form.setValue("amount", "12.5");
      result.current.form.setValue("date", "2026-07-06T10:00:00.000");
    });

    await act(async () => {
      result.current.handleSaveExpense();
    });

    await waitFor(() => {
      expect(expensesApi.create).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: 12500,
          category: "Lainnya",
          name: "Kopi susu",
          paymentMethod: "Cash",
          type: "expense",
        })
      );
    });
    expect(Haptics.impactAsync).toHaveBeenCalledWith(
      Haptics.ImpactFeedbackStyle.Medium
    );
  });

  it("loads an item into the form and saves it through update", async () => {
    const { result } = renderHook(() => useExpenseListViewModel());

    act(() => {
      result.current.handleItemPress(expenseC);
    });

    await waitFor(() => {
      expect(result.current.editedItem).toEqual(expenseC);
      expect(result.current.form.getValues("name")).toBe("Makan siang");
      expect(result.current.form.getValues("amount")).toBe("20");
    });

    await act(async () => {
      result.current.handleSaveExpense();
    });

    await waitFor(() => {
      expect(expensesApi.update).toHaveBeenCalledWith(
        expect.objectContaining({
          id: expenseC.id,
          amount: 20000,
          name: "Makan siang",
        })
      );
    });
  });

  it("confirms and removes an item on long press", async () => {
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const { result } = renderHook(() => useExpenseListViewModel());

    await act(async () => {
      await result.current.handleItemLongPress(expenseB);
    });

    const buttons = alertSpy.mock.calls[0][2] as Array<{
      onPress?: () => Promise<void>;
      text: string;
    }>;

    await act(async () => {
      await buttons.find((button) => button.text === "Hapus")?.onPress?.();
    });

    expect(expensesApi.remove).toHaveBeenCalledWith(expenseB);
    expect(Haptics.impactAsync).toHaveBeenNthCalledWith(
      1,
      Haptics.ImpactFeedbackStyle.Medium
    );
    expect(Haptics.impactAsync).toHaveBeenNthCalledWith(
      2,
      Haptics.ImpactFeedbackStyle.Medium
    );
  });

  it("opens a day-detail sheet and fetches expenses for the selected header", async () => {
    const { result } = renderHook(() => useExpenseListViewModel());
    const header = {
      date: "2026-07-06T00:00:00.000",
      displayDate: "hari ini, 6 jul",
      id: "header-2026-07-06",
      totalAmount: 30000,
      type: "header" as const,
    };

    await act(async () => {
      await result.current.handleSectionHeaderListPress(header);
    });

    expect(result.current.openedDayDetail).toEqual(header);
    expect(expensesApi.getExpensesByASingleDay).toHaveBeenCalledWith(
      header.date
    );
  });

  it("uses the selected day with the current time when adding from day detail", async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-07-06T15:30:20.000"));

    const { result } = renderHook(() => useExpenseListViewModel());
    const header = {
      date: "2026-07-01T00:00:00.000",
      displayDate: "wednesday 1 jul",
      id: "header-2026-07-01",
      totalAmount: 30000,
      type: "header" as const,
    };

    await act(async () => {
      await result.current.handleSectionHeaderListPress(header);
    });

    act(() => {
      result.current.handleAddButtonPressOnDayDetailSheet();
    });

    const selectedDate = dayjs(result.current.form.getValues("date"));
    expect(selectedDate.date()).toBe(1);
    expect(selectedDate.hour()).toBe(15);
    expect(selectedDate.minute()).toBe(30);
  });

  it("formats totals and calendar labels", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2025-01-01T00:00:00.000"));
    expensesApi = createExpensesApi({
      expensesByASingleDay: [expenseB, expenseC],
    });
    mockUseExpenses.mockReturnValue(expensesApi);

    const { result } = renderHook(() => useExpenseListViewModel());

    expect(result.current.getTotalExpensesByDate()).toMatch(/^Rp\s30\.000$/);
    expect(result.current.getWeekOfMonth(dayjs("2026-07-15"))).toBe(3);
    expect(result.current.getDayOfMonth(dayjs("2026-07-15"))).toBe(15);
    expect(result.current.getMonthTitle()).toBe("July 2026");
  });

  it("calculates dashboard stats for the active month", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-07-10T12:00:00.000"));

    const todayBreakfast: Expense = {
      ...expenseA,
      id: 4,
      amount: 12000,
      date: "2026-07-10T08:00:00.000",
      name: "Bubur",
    };
    const todayCoffee: Expense = {
      ...expenseB,
      id: 5,
      amount: 18000,
      date: "2026-07-10T10:00:00.000",
      name: "Coffee",
    };

    expensesApi = createExpensesApi({
      expenses: [todayBreakfast, todayCoffee, expenseC],
      totalSpending: 90000,
    });
    mockUseExpenses.mockReturnValue(expensesApi);

    const { result } = renderHook(() => useExpenseListViewModel());

    expect(result.current.dashboardStats).toEqual({
      averageDailyAmount: 9000,
      monthAmount: 90000,
      todayAmount: 30000,
    });
  });

  it("skips today amount work for historical months", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-07-10T12:00:00.000"));

    expensesApi = createExpensesApi({
      dateRange: {
        start: "2026-06-01T00:00:00.000",
        end: "2026-06-30T23:59:59.999",
      },
      expenses: [
        {
          ...expenseA,
          date: "2026-07-10T08:00:00.000",
        },
      ],
      totalSpending: 60000,
    });
    mockUseExpenses.mockReturnValue(expensesApi);

    const { result } = renderHook(() => useExpenseListViewModel());

    expect(result.current.dashboardStats).toEqual({
      averageDailyAmount: 2000,
      monthAmount: 60000,
      todayAmount: 0,
    });
  });

  it("updates the date range when changing months", () => {
    const { result } = renderHook(() => useExpenseListViewModel());
    const previousRange = {
      start: "2026-07-10T10:00:00.000",
      end: "2026-07-20T10:00:00.000",
    };

    act(() => {
      result.current.handleChangeMonth("prev");
    });

    const prevUpdater = expensesApi.setDateRange.mock.calls[0][0];
    const prevRange = prevUpdater(previousRange);
    expect(dayjs(prevRange.start).month()).toBe(5);
    expect(dayjs(prevRange.start).date()).toBe(1);
    expect(dayjs(prevRange.end).month()).toBe(5);

    act(() => {
      result.current.handleChangeMonth("next");
    });

    const nextUpdater = expensesApi.setDateRange.mock.calls[1][0];
    const nextRange = nextUpdater(previousRange);
    expect(dayjs(nextRange.start).month()).toBe(7);
    expect(dayjs(nextRange.start).date()).toBe(1);
    expect(dayjs(nextRange.end).month()).toBe(7);
  });

  it("jumps back to the current month", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-07-10T12:00:00.000"));

    const { result } = renderHook(() => useExpenseListViewModel());

    act(() => {
      result.current.backToCurrentMonth();
    });

    const range = expensesApi.setDateRange.mock.calls[0][0];
    expect(dayjs(range.start).format("YYYY-MM-DD")).toBe("2026-07-01");
    expect(dayjs(range.end).format("YYYY-MM-DD")).toBe("2026-07-31");
  });

  it("debounces non-empty search queries and refetches blank ones", () => {
    jest.useFakeTimers();
    const { result } = renderHook(() => useExpenseListViewModel());
    expensesApi.refetch.mockClear();

    act(() => {
      result.current.setSearchQuery(" kopi ");
    });
    act(() => {
      jest.advanceTimersByTime(299);
    });

    expect(expensesApi.search).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(1);
    });

    expect(expensesApi.search).toHaveBeenCalledWith("kopi");

    act(() => {
      result.current.setSearchQuery(" ");
    });

    expect(expensesApi.refetch).toHaveBeenCalledTimes(1);
  });

  it("moves focus back to the name input when backspacing on an empty amount", () => {
    const { result } = renderHook(() => useExpenseListViewModel());
    const focus = jest.fn();

    act(() => {
      (result.current.inputExpenseNameRef as any).current = { focus };
      result.current.form.setValue("amount", "");
      result.current.handleOnBackspacePressWhenExpenseInputAmountEmpty({
        nativeEvent: { key: "Backspace" },
      } as any);
    });

    expect(focus).toHaveBeenCalledTimes(1);
  });
});
