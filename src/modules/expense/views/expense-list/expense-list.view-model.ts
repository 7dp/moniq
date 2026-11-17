import BottomSheet, {
  BottomSheetModal,
  SNAP_POINT_TYPE,
} from "@gorhom/bottom-sheet";
import { LegendListRef } from "@legendapp/list/react-native";
import dayjs from "dayjs";
import * as Haptics from "expo-haptics";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { useForm } from "react-hook-form";
import {
  Alert,
  BackHandler,
  Keyboard,
  TextInputKeyPressEvent,
  ToastAndroid,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Expense } from "../../db";
import { getExpenseErrorMessage } from "../../errors";
import { useExpenses } from "../../hooks";
import { expenseRepository } from "../../repositories";
import { DAY_IN_A_WEEK, getFormattedAmount, getFriendlyDay } from "../../utils";

const THOUSAND = 1000;
const DEFAULT_DATE_STR = dayjs().toISOString();

// New types for our grouped list
type Item = {
  type: "item";
  data: Expense;
  id: string;
  isFirst: boolean;
  isLast: boolean;
};

export type Header = {
  type: "header";
  date: string;
  displayDate: string;
  totalAmount: number;
  id: string;
};

export type ListItem = Item | Header;

export function useExpenseListViewModel() {
  const listRef = useRef<LegendListRef>(null);
  const lastSearchQueryRef = useRef("");

  const searchSheetRef = useRef<BottomSheet>(null);
  // @ts-ignore
  const searchInputRef = useRef<BottomSheetTextInput>(null);
  const [searchSheetIndex, setSearchSheetIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");

  const bottomSheetRef = useRef<BottomSheetModal>(null);
  const dayDetailSheetRef = useRef<BottomSheetModal>(null);
  // @ts-ignore
  const inputExpenseNameRef = useRef<BottomSheetTextInput>(null);
  // @ts-ignore
  const inputExpenseAmountRef = useRef<BottomSheetTextInput>(null);
  const [isKUom, toggleIsKUom] = useReducer((prev) => !prev, true);
  const [editedItem, setEditedItem] = useState<Expense | null>(null);
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [openedSheet, setOpenedSheet] = useState<{
    main: boolean;
    dayDetail: boolean;
  }>({ dayDetail: false, main: false });
  const [openedDayDetail, setOpenedDayDetail] = useState<Header | null>(null);

  const form = useForm({
    defaultValues: {
      name: "",
      amount: "",
      date: DEFAULT_DATE_STR,
    },
    mode: "onTouched",
  });

  const inset = useSafeAreaInsets();
  const expenses = useExpenses(expenseRepository);

  const { groupedExpenses, stickyIndices } = useMemo(() => {
    if (!expenses.expenses || expenses.expenses.length === 0) {
      return { groupedExpenses: [], stickyIndices: [] };
    }

    const preparedExpenses = expenses.expenses.map((expense) => ({
      data: expense,
      timestamp: Date.parse(expense.date),
    }));
    let isSortedNewestFirst = true;

    for (let i = 1; i < preparedExpenses.length; i++) {
      if (preparedExpenses[i - 1].timestamp < preparedExpenses[i].timestamp) {
        isSortedNewestFirst = false;
        break;
      }
    }

    const sortedExpenses = isSortedNewestFirst
      ? preparedExpenses
      : [...preparedExpenses].sort((a, b) => b.timestamp - a.timestamp);

    const grouped = new Map<
      string,
      {
        date: dayjs.Dayjs;
        dayKey: string;
        expenses: { data: Expense; timestamp: number }[];
        totalAmount: number;
      }
    >();

    for (const expense of sortedExpenses) {
      const expenseDate = dayjs(expense.data.date);
      const day = expenseDate.startOf("day");
      const dayKey = day.toISOString();
      const group = grouped.get(dayKey);

      if (group) {
        group.expenses.push(expense);
        group.totalAmount += expense.data.amount;
        continue;
      }

      grouped.set(dayKey, {
        date: day,
        dayKey,
        expenses: [expense],
        totalAmount: expense.data.amount,
      });
    }

    const result: ListItem[] = [];
    const headerIndices: number[] = [];

    for (const group of grouped.values()) {
      headerIndices.push(result.length);

      result.push({
        type: "header",
        displayDate: getFriendlyDay(group.date),
        date: group.dayKey,
        totalAmount: group.totalAmount,
        id: `header-${group.dayKey}`,
      });

      for (let j = 0; j < group.expenses.length; j++) {
        const expense = group.expenses[j].data;
        result.push({
          type: "item",
          data: expense,
          id: `expense-${expense.id}`,
          isFirst: j === 0,
          isLast: j === group.expenses.length - 1,
        });
      }
    }

    return { groupedExpenses: result, stickyIndices: headerIndices };
  }, [expenses.expenses]);

  const todayAmount = useMemo(() => {
    const currentDate = dayjs();
    const isCurrentMonth = dayjs(expenses.dateRange.start).isSame(
      currentDate,
      "month",
    );

    if (!isCurrentMonth) {
      return 0;
    }

    const startOfToday = currentDate.startOf("day").valueOf();
    const endOfToday = currentDate.endOf("day").valueOf();
    let todayAmount = 0;

    for (const expense of expenses.expenses) {
      const expenseDate = Date.parse(expense.date);

      if (expenseDate >= startOfToday && expenseDate <= endOfToday) {
        todayAmount += expense.amount;
      }
    }

    return todayAmount;
  }, [expenses.dateRange.start, expenses.expenses]);

  const dashboardStats = useMemo(() => {
    const currentDate = dayjs();
    const rangeStart = dayjs(expenses.dateRange.start);
    const isCurrentMonth = rangeStart.isSame(currentDate, "month");
    const daysForAverage = isCurrentMonth
      ? currentDate.date()
      : rangeStart.daysInMonth();
    const averageDailyAmount =
      daysForAverage > 0 ? expenses.totalSpending / daysForAverage : 0;

    return {
      averageDailyAmount,
      monthAmount: expenses.totalSpending,
      todayAmount,
    };
  }, [expenses.dateRange.start, expenses.totalSpending, todayAmount]);

  const searchSheetSnapPoints = useMemo(
    () => [inset.bottom + 40],
    [inset.bottom],
  );

  async function handlePullRefresh() {
    await expenses.refetch();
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
    pos: number,
    t: SNAP_POINT_TYPE,
  ) {
    setSearchSheetIndex(index);
    if (index === 0) {
      if (Keyboard.isVisible()) {
        Keyboard.dismiss();
      }
      searchInputRef.current?.blur();
    }
  }

  function openSheet() {
    bottomSheetRef.current?.present();
  }

  function openDayDetailSheet() {
    dayDetailSheetRef.current?.present();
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
    const amount = rawAmount.trim();
    const name = rawName.trim();
    const isoDate = dayjs(rawDate).toISOString();

    const properAmount = isKUom
      ? parseFloat(amount) * THOUSAND
      : parseFloat(amount);

    if (editedItem) {
      try {
        await expenses.update({
          ...editedItem,
          name,
          amount: properAmount,
          date: isoDate,
        });

        bottomSheetRef.current?.dismiss();
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch (error) {
        ToastAndroid.show(getExpenseErrorMessage(error), ToastAndroid.LONG);
      }
    } else {
      try {
        await expenses.create({
          name,
          amount: properAmount,
          date: isoDate,
          type: "expense",
          category: "Lainnya",
          paymentMethod: "Cash",
        });

        bottomSheetRef.current?.dismiss();
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch (error) {
        ToastAndroid.show(getExpenseErrorMessage(error), ToastAndroid.LONG);
      }
    }
  }

  async function handleSaveExpense() {
    form.handleSubmit(handleOnSaveExpenseValid)();
  }

  function handleItemPress(item: Expense) {
    setEditedItem(item);
    form.setValue("name", item.name);
    form.setValue(
      "amount",
      isKUom ? (item.amount / THOUSAND).toString() : item.amount.toString(),
    );
    form.setValue("date", dayjs(item.date).format());

    openSheet();
  }

  async function removeItem(item: Expense) {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await expenses.remove(item);
    } catch (error) {
      ToastAndroid.show(getExpenseErrorMessage(error), ToastAndroid.LONG);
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
      setOpenedSheet((prev) => ({ ...prev, main: false }));
      setEditedItem(null);
      form.reset({ name: "", amount: "", date: DEFAULT_DATE_STR });

      if (Keyboard.isVisible()) {
        Keyboard.dismiss();
      }
    } else {
      setOpenedSheet((prev) => ({ ...prev, main: true }));
      // make sure date-time match current time
      if (!editedItem && !openedDayDetail) {
        form.setValue("date", dayjs().toISOString());
      }
    }
  }

  function handleDayDetailSheetChanges(index: number) {
    if (index === -1) {
      setOpenedSheet((prev) => ({ ...prev, dayDetail: false }));
    } else {
      setOpenedSheet((prev) => ({ ...prev, dayDetail: true }));
    }
  }

  function openDatePicker() {
    setIsDatePickerOpen(true);
  }

  function closeDatePicker() {
    setIsDatePickerOpen(false);
  }

  function confirmDateSelection(date: Date) {
    form.setValue("date", dayjs(date).format());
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
  }, [openedSheet.dayDetail, openedSheet.main]);

  const handleKeyboardDidHide = useCallback(() => {
    if (openedSheet.main) {
      bottomSheetRef.current?.collapse();
      return;
    }
    if (openedSheet.dayDetail) {
      dayDetailSheetRef.current?.collapse();
      return;
    }
  }, [openedSheet.dayDetail, openedSheet.main]);

  async function handleSectionHeaderListPress(item: Header) {
    openDayDetailSheet();
    setOpenedDayDetail(item);
    await expenses.getExpensesByASingleDay(item.date);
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

      form.setValue("date", anotherDayWithCurrentTime);
    }
  }

  function handleFilterExpenseByDatePress() {
    // TODO: implement menu view
  }

  const totalExpensesByDate = useMemo(
    () =>
      getFormattedAmount(
        expenses.expensesByASingleDay.reduce<number>(
          (sum, item) => sum + item.amount,
          0,
        ),
      ),
    [expenses.expensesByASingleDay],
  );

  function getTotalExpensesByDate(): string {
    return totalExpensesByDate;
  }

  function getWeekOfMonth(date = dayjs()): number {
    const dayOfMonth = date.date();
    return Math.ceil(dayOfMonth / DAY_IN_A_WEEK);
  }

  function getDayOfMonth(date = dayjs()): number {
    return date.date();
  }

  function handleChangeMonth(direction: "prev" | "next") {
    if (direction === "prev") {
      expenses.setDateRange((prev) => ({
        start: dayjs(prev.start)
          .subtract(1, "month")
          .startOf("month")
          .toISOString(),
        end: dayjs(prev.end).subtract(1, "month").endOf("month").toISOString(),
      }));
      return;
    }

    if (direction === "next") {
      expenses.setDateRange((prev) => ({
        start: dayjs(prev.start).add(1, "month").startOf("month").toISOString(),
        end: dayjs(prev.end).add(1, "month").endOf("month").toISOString(),
      }));
      return;
    }
  }

  function backToCurrentMonth() {
    const currentDate = dayjs();

    expenses.setDateRange({
      start: currentDate.startOf("month").toISOString(),
      end: currentDate.endOf("month").toISOString(),
    });
  }

  function getMonthTitle(): string {
    const isInTheSameYearAsCurrentYear = dayjs(expenses.dateRange.start).isSame(
      dayjs(),
      "year",
    );
    return dayjs(expenses.dateRange.start).format(
      isInTheSameYearAsCurrentYear ? "MMMM" : "MMMM YYYY",
    );
  }

  function shouldShowWeekNumber(): boolean {
    const isCurrentMonth = dayjs(expenses.dateRange.start).isSame(
      dayjs(),
      "month",
    );
    return isCurrentMonth;
  }

  function isCurrentMonth(): boolean {
    return dayjs(expenses.dateRange.start).isSame(dayjs(), "month");
  }

  const syncSearchResults = useEffectEvent((query: string) => {
    if (!query) {
      expenses.refetch();
      return;
    }

    lastSearchQueryRef.current = query;
    expenses.search(query);
  });

  useEffect(() => {
    const q = searchQuery.trim();

    if (!q) {
      if (lastSearchQueryRef.current) {
        lastSearchQueryRef.current = "";
        syncSearchResults(q);
      }
      return;
    }

    const handler = setTimeout(() => {
      syncSearchResults(q);
    }, 300);

    return () => clearTimeout(handler);
  }, [
    expenses.dateRange.end,
    expenses.dateRange.start,
    searchQuery,
    syncSearchResults,
  ]);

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
    expensesByASingleDay: expenses.expensesByASingleDay,
    getTotalExpensesByDate,
    handleAddButtonPressOnDayDetailSheet,
    handleDayDetailSheetChanges,
    getWeekOfMonth,
    getDayOfMonth,
    chartData: expenses.chartData,
    dashboardStats,
    totalSpending: expenses.totalSpending,
    handleOnBackspacePressWhenExpenseInputAmountEmpty,
    handleChangeMonth,
    backToCurrentMonth,
    dateRange: expenses.dateRange,
    getMonthTitle,
    shouldShowWeekNumber,
    searchSheetRef,
    searchInputRef,
    searchSheetSnapPoints,
    handleSearchSheetOnChange,
    handleSearchButtonPress,
    setSearchQuery,
    searchQuery,
    isCurrentMonth,
    loadError: expenses.loadError,
    retryLoad: expenses.refetch,
    isLoading: expenses.isLoading,
  };
}
