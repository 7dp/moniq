import type { Feedback } from "@/app/feedback";
import { typography } from "@/core/theme";
import type { LegendListRef } from "@legendapp/list/react-native";
import dayjs from "dayjs";
import { useMemo, useRef } from "react";
import {
  Alert,
  Keyboard,
  TextInput,
  type TextInputKeyPressEvent,
  type TextStyle,
} from "react-native";
import type { barDataItem } from "react-native-gifted-charts";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useUnistyles } from "react-native-unistyles";
import {
  calculateAvgDailyAmount,
  calculateExpenseChartPoints,
  calculateTodayAmount,
  InvalidExpenseAmountError,
  selectExpenseList,
  toNewExpense,
  toUpdatedExpense,
  type Expense,
  type ExpenseListDataRow,
} from "../../domain";
import {
  useExpenseActions,
  useExpenseDateRange,
  useExpenseList,
  useExpenseTotalSpending,
} from "../../hooks";
import type { ExpenseRepository } from "../../repositories";
import { getFriendlyDay } from "../../utils";
import type { ExpenseListRow } from "./expense-list.types";
import {
  useExpenseDayDetail,
  useExpenseEditor,
  useExpenseMonthNavigation,
  useExpenseSearchSheet,
  useExpenseSheets,
} from "./hooks";

export function useExpenseListViewModel(
  repository: ExpenseRepository,
  feedback: Feedback,
) {
  const listRef = useRef<LegendListRef>(null);

  const inputExpenseNameRef = useRef<TextInput>(null);
  const inputExpenseAmountRef = useRef<TextInput>(null);

  const {
    form,
    isKUom,
    toggleIsKUom,
    editedItem,
    isDatePickerOpen,
    setIsDatePickerOpen,
    editExpense,
    resetEditor,
    setExpenseDate,
  } = useExpenseEditor();

  const {
    mainSheetIndex,
    dayDetailSheetIndex,
    openSheet,
    openDayDetailSheet,
    setMainSheetIndex,
    setDayDetailSheetIndex,
  } = useExpenseSheets();

  const { theme } = useUnistyles();

  const inset = useSafeAreaInsets();

  const { dateRange, setDateRange } = useExpenseDateRange();
  const expenseList = useExpenseList(repository, dateRange);
  const totals = useExpenseTotalSpending(repository, dateRange);

  const expenseActions = useExpenseActions(repository);

  const dayDetail = useExpenseDayDetail({
    repository,
    openDayDetailSheet,
    openEditorSheet: openSheet,
    setExpenseDate,
  });

  const searchSheet = useExpenseSearchSheet({
    search: expenseList.search,
    dateRangeStart: dateRange.start,
    dateRangeEnd: dateRange.end,
  });

  const monthNavigation = useExpenseMonthNavigation({
    dateRange,
    setDateRange,
  });

  const { groupedExpenses, stickyIndices } = useMemo(() => {
    const selected = selectExpenseList(expenseList.visibleExpenses);
    const rows: ExpenseListRow[] = selected.groupedExpenses.map(
      (row: ExpenseListDataRow) =>
        row.type === "header"
          ? { ...row, displayDate: getFriendlyDay(dayjs(row.date)) }
          : row,
    );

    return { groupedExpenses: rows, stickyIndices: selected.stickyIndices };
  }, [expenseList.visibleExpenses]);

  const todayAmount = calculateTodayAmount(
    expenseList.visibleExpenses,
    dayjs(dateRange.start),
    dayjs(),
  );

  const avgDailyAmount = calculateAvgDailyAmount(
    dayjs(dateRange.start),
    totals.totalSpending,
    dayjs(),
  );

  const dashboardStats = useMemo(() => {
    return {
      avgDailyAmount,
      monthAmount: totals.totalSpending,
      todayAmount,
    };
  }, [avgDailyAmount, totals.totalSpending, todayAmount]);

  const chartData = useMemo(() => {
    const points = calculateExpenseChartPoints(
      expenseList.allMonthExpenses,
      dayjs(dateRange.start),
      dayjs(dateRange.end),
      dayjs(),
    );

    const currentWeekLabelStyle: TextStyle[] = [
      typography.heading5,
      typography.semibold,
      {
        color: theme.colors.accents.storm,
        textDecorationLine: "underline",
      },
    ];

    return points.map<barDataItem>((point) => ({
      label: point.label,
      value: point.value,
      labelTextStyle: point.isCurrentWeek ? currentWeekLabelStyle : undefined,
    }));
  }, [
    dateRange.end,
    dateRange.start,
    expenseList.allMonthExpenses,
    theme.colors.accents.storm,
  ]);

  async function handlePullRefresh() {
    await expenseList.refetch();
  }

  async function retryLoad() {
    await Promise.all([expenseList.refetch(), totals.refetch()]);
  }

  function focusToAmountInput() {
    inputExpenseAmountRef.current?.focus();
  }

  function handleAmountInputOnSubmitEditing() {
    inputExpenseAmountRef.current?.blur();
    Keyboard.dismiss();
  }

  function handleOnBackspacePressWhenExpenseInputAmountEmpty(
    event: TextInputKeyPressEvent,
  ) {
    if (
      form.getValues("amount").length === 0 &&
      event.nativeEvent.key === "Backspace"
    ) {
      inputExpenseNameRef.current?.focus();
    }
  }

  async function handleOnSaveExpenseValid() {
    const {
      amount: rawAmount,
      name: rawName,
      date: rawDate,
    } = form.getValues();

    const isoDate = dayjs(rawDate).toISOString();

    const values = {
      name: rawName,
      amount: rawAmount,
      date: isoDate,
    };

    try {
      if (editedItem) {
        await expenseActions.update(
          toUpdatedExpense(editedItem, values, isKUom),
        );
      } else {
        await expenseActions.create(toNewExpense(values, isKUom));
      }

      handleEditorSheetIndexChange(0);
      await feedback.haptic();
    } catch (error) {
      if (error instanceof InvalidExpenseAmountError) {
        Alert.alert("nominal tidak valid", error.message);
      }
      // Repository errors are shown by useExpenseErrorToast.
    }
  }

  async function handleSaveExpense() {
    await form.handleSubmit(handleOnSaveExpenseValid, () => {
      Alert.alert("periksa expense", "nama dan nominal harus valid.");
    })();
  }

  function handleItemPress(item: Expense) {
    editExpense(item);
    openSheet();
  }

  function openNewSheet() {
    setExpenseDate(dayjs().toISOString());
    openSheet();
  }

  async function removeItem(item: Expense) {
    await feedback.haptic();
    try {
      await expenseActions.remove(item);
    } catch {
      // Error sudah disimpan oleh useExpenseActions.actionError.
    }
  }

  async function handleItemLongPress(item: Expense) {
    Alert.alert(
      "hapus item ini?",
      "item tidak bisa dikembalikan setelah dihapus",
      [
        {
          text: "batal",
          style: "cancel",
        },
        {
          text: "hapus",
          style: "destructive",
          onPress: async () => await removeItem(item),
        },
      ],
      {
        cancelable: true,
      },
    );

    await feedback.haptic();
  }

  function handleEditorSheetIndexChange(index: number) {
    if (index === 0) {
      inputExpenseNameRef.current?.blur();
      inputExpenseAmountRef.current?.blur();
      Keyboard.dismiss();
    }
    setMainSheetIndex(index);
  }

  function handleSheetChanges(index: number) {
    if (index === 0) {
      resetEditor();
      if (Keyboard.isVisible()) Keyboard.dismiss();
    }
  }

  function openDatePicker() {
    setIsDatePickerOpen(true);
  }

  function closeDatePicker() {
    setIsDatePickerOpen(false);
  }

  function confirmDateSelection(date: Date) {
    setExpenseDate(dayjs(date).format());
    closeDatePicker();
    Keyboard.dismiss();
  }

  function getFriendlyDateFormat(dateStr: string) {
    const date = dayjs(dateStr);
    return `${getFriendlyDay(date).split(",").at(0)?.trim()}, ${date.format(
      "HH:mm",
    )}`;
  }

  return {
    handlePullRefresh,
    listRef,
    handleSaveExpense,
    inset,
    groupedExpenses,
    stickyIndices,
    handleItemPress,
    mainSheetIndex,
    handleEditorSheetIndexChange,
    openSheet: openNewSheet,
    handleSheetChanges,
    inputExpenseAmountRef,
    inputExpenseNameRef,
    form,
    isKUom,
    toggleIsKUom,
    focusToAmountInput,
    handleAmountInputOnSubmitEditing,
    handleItemLongPress,
    openDatePicker,
    isDatePickerOpen,
    editedItem,
    closeDatePicker,
    confirmDateSelection,
    getFriendlyDateFormat,
    dayDetailSheetIndex,
    setDayDetailSheetIndex,
    chartData,
    dashboardStats,
    totalSpending: totals.totalSpending,
    handleOnBackspacePressWhenExpenseInputAmountEmpty,
    dateRange,
    loadError: expenseList.loadError ?? totals.loadError,
    retryLoad,
    isLoading: expenseList.isLoading || totals.isLoading,
    actionError: expenseActions.actionError,
    ...dayDetail,
    ...searchSheet,
    ...monthNavigation,
  };
}
