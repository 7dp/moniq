import { typography } from "@/core/theme";
import BottomSheet, { SNAP_POINT_TYPE } from "@gorhom/bottom-sheet";
import type { LegendListRef } from "@legendapp/list/react-native";
import dayjs from "dayjs";
import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  BackHandler,
  Keyboard,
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
  selectExpenseList,
  toNewExpense,
  toUpdatedExpense,
  type Expense,
  type ExpenseListDataRow,
} from "../../domain";
import {
  useExpenseActions,
  useExpenseDateRange,
  useExpenseDayDetails,
  useExpenseList,
  useExpenseTotalSpending,
} from "../../hooks";
import type { ExpenseRepository } from "../../repositories";
import { getFormattedAmount, getFriendlyDay } from "../../utils";
import { useExpenseEditor } from "./useExpenseEditor";
import { useExpenseMonthNavigation } from "./useExpenseMonthNavigation";
import { useExpenseSearch } from "./useExpenseSearch";
import { useExpenseSheets } from "./useExpenseSheets";
import type { ExpenseListHeader, ExpenseListRow } from "./expense-list.types";

export function useExpenseListViewModel(repository: ExpenseRepository) {
  const listRef = useRef<LegendListRef>(null);

  const searchSheetRef = useRef<BottomSheet>(null);
  // @ts-ignore
  const searchInputRef = useRef<BottomSheetTextInput>(null);
  const [searchSheetIndex, setSearchSheetIndex] = useState(0);

  // @ts-ignore
  const inputExpenseNameRef = useRef<BottomSheetTextInput>(null);
  // @ts-ignore
  const inputExpenseAmountRef = useRef<BottomSheetTextInput>(null);

  const [openedDayDetail, setOpenedDayDetail] =
    useState<ExpenseListHeader | null>(null);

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
    bottomSheetRef,
    dayDetailSheetRef,
    openedSheet,
    openSheet,
    openDayDetailSheet,
    setMainSheetOpen,
    setDayDetailSheetOpen,
  } = useExpenseSheets();

  const { theme } = useUnistyles();

  const inset = useSafeAreaInsets();

  const { dateRange, setDateRange } = useExpenseDateRange();
  const expenseList = useExpenseList(repository, dateRange);
  const totals = useExpenseTotalSpending(repository, dateRange);

  const expenseActions = useExpenseActions(repository);

  const dayDetails = useExpenseDayDetails(repository);

  const { searchQuery, setSearchQuery } = useExpenseSearch({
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
  },
    [expenseList.visibleExpenses],
  );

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

  const searchSheetSnapPoints = useMemo(
    () => [inset.bottom + 40],
    [inset.bottom],
  );

  async function handlePullRefresh() {
    await expenseList.refetch();
  }

  async function retryLoad() {
    await Promise.all([expenseList.refetch(), totals.refetch()]);
  }

  function openSearchSheet() {
    searchSheetRef.current?.expand();
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 200);
  }

  function closeSearchSheet() {
    if (Keyboard.isVisible()) {
      Keyboard.dismiss();
    }
    searchInputRef.current?.blur();
    searchSheetRef.current?.collapse();
  }

  function handleSearchButtonPress() {
    if (searchSheetIndex === 0) {
      openSearchSheet();
    } else {
      closeSearchSheet();
    }
  }

  function handleSearchSheetOnChange(
    index: number,
    _pos: number,
    _t: SNAP_POINT_TYPE,
  ) {
    setSearchSheetIndex(index);
    if (index === 0) {
      if (Keyboard.isVisible()) {
        Keyboard.dismiss();
      }
      searchInputRef.current?.blur();
    }
  }

  function focusToAmountInput() {
    inputExpenseAmountRef.current?.focus();
  }

  function handleAmountInputOnSubmitEditing() {
    inputExpenseAmountRef.current?.blur();
    bottomSheetRef.current?.collapse();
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

    if (editedItem) {
      try {
        await expenseActions.update(
          toUpdatedExpense(editedItem, values, isKUom),
        );

        bottomSheetRef.current?.dismiss();
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch {
        // Error sudah disimpan oleh useExpenseActions.actionError.
      }
    } else {
      try {
        await expenseActions.create(toNewExpense(values, isKUom));

        bottomSheetRef.current?.dismiss();
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch {
        // Error sudah disimpan oleh useExpenseActions.actionError.
      }
    }
  }

  async function handleSaveExpense() {
    form.handleSubmit(handleOnSaveExpenseValid)();
  }

  function handleItemPress(item: Expense) {
    editExpense(item);
    openSheet();
  }

  async function removeItem(item: Expense) {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await expenseActions.remove(item);
    } catch {
      // Error sudah disimpan oleh useExpenseActions.actionError.
    }
  }

  async function handleItemLongPress(item: Expense) {
    Alert.alert(
      "Hapus item ini?",
      "Item tidak akan dapat di-recover",
      [
        {
          text: "Batal",
          style: "cancel",
        },
        {
          text: "Hapus",
          style: "destructive",
          onPress: async () => await removeItem(item),
        },
      ],
      {
        cancelable: true,
      },
    );

    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }

  function handleSheetChanges(index: number) {
    if (index === -1) {
      setMainSheetOpen(false);
      resetEditor();

      if (Keyboard.isVisible()) {
        Keyboard.dismiss();
      }
    } else {
      setMainSheetOpen(true);

      // make sure date-time match current time
      if (!editedItem && !openedDayDetail) {
        setExpenseDate(dayjs().toISOString());
      }
    }
  }

  function handleDayDetailSheetChanges(index: number) {
    setDayDetailSheetOpen(index !== -1);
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
    bottomSheetRef.current?.collapse();
  }

  function getFriendlyDateFormat(dateStr: string) {
    const date = dayjs(dateStr);
    return `${getFriendlyDay(date).split(",").at(0)?.trim()}, ${date.format(
      "HH:mm",
    )}`;
  }

  const handleBackPress = useCallback((): boolean => {
    if (openedSheet.main) {
      bottomSheetRef.current?.dismiss();
      return true;
    }
    if (openedSheet.dayDetail) {
      dayDetailSheetRef.current?.dismiss();
      return true;
    }

    return false;
  }, [
    bottomSheetRef,
    dayDetailSheetRef,
    openedSheet.dayDetail,
    openedSheet.main,
  ]);

  const handleKeyboardDidHide = useCallback(() => {
    if (openedSheet.main) {
      bottomSheetRef.current?.collapse();
      return;
    }
    if (openedSheet.dayDetail) {
      dayDetailSheetRef.current?.collapse();
      return;
    }
  }, [
    bottomSheetRef,
    dayDetailSheetRef,
    openedSheet.dayDetail,
    openedSheet.main,
  ]);

  async function handleSectionHeaderListPress(item: ExpenseListHeader) {
    openDayDetailSheet();
    setOpenedDayDetail(item);
    await dayDetails.loadByDate(dayjs(item.date));
  }

  function handleAddButtonPressOnDayDetailSheet() {
    openSheet();

    if (openedDayDetail?.date) {
      const now = dayjs();
      const anotherDayWithCurrentTime = dayjs(openedDayDetail.date)
        .hour(now.hour())
        .minute(now.minute())
        .second(now.second())
        .millisecond(now.millisecond())
        .toISOString();

      setExpenseDate(anotherDayWithCurrentTime);
    }
  }

  function handleFilterExpenseByDatePress() {
    // TODO: implement menu view
  }

  const totalExpensesByDate = useMemo(
    () =>
      getFormattedAmount(
        dayDetails.expenses.reduce<number>((sum, item) => sum + item.amount, 0),
      ),
    [dayDetails.expenses],
  );

  function getTotalExpensesByDate(): string {
    return totalExpensesByDate;
  }

  useEffect(() => {
    const unsubBackHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      handleBackPress,
    );

    const unsubKeyboard = Keyboard.addListener(
      "keyboardDidHide",
      handleKeyboardDidHide,
    );

    return () => {
      unsubBackHandler.remove();
      unsubKeyboard.remove();
    };
  }, [handleBackPress, handleKeyboardDidHide]);

  return {
    handlePullRefresh,
    listRef,
    handleSaveExpense,
    inset,
    groupedExpenses,
    stickyIndices,
    handleItemPress,
    bottomSheetRef,
    openSheet,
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
    handleBackPress,
    handleKeyboardDidHide,
    handleSectionHeaderListPress,
    dayDetailSheetRef,
    openedDayDetail,
    handleFilterExpenseByDatePress,
    expensesByASingleDay: dayDetails.expenses,
    getTotalExpensesByDate,
    handleAddButtonPressOnDayDetailSheet,
    handleDayDetailSheetChanges,
    chartData,
    dashboardStats,
    totalSpending: totals.totalSpending,
    handleOnBackspacePressWhenExpenseInputAmountEmpty,
    dateRange,
    dayDetailLoadError: dayDetails.loadError,
    isDayDetailLoading: dayDetails.isLoading,
    searchSheetRef,
    searchInputRef,
    searchSheetSnapPoints,
    handleSearchSheetOnChange,
    handleSearchButtonPress,
    setSearchQuery,
    searchQuery,
    loadError: expenseList.loadError ?? totals.loadError,
    retryLoad,
    isLoading: expenseList.isLoading || totals.isLoading,
    actionError: expenseActions.actionError,
    ...monthNavigation,
  };
}
