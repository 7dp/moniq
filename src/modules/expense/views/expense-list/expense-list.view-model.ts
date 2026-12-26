import type { Feedback } from "@/core/feedback";
import dayjs from "dayjs";
import { useMemo } from "react";
import {
  selectExpenseDashboard,
  selectExpenseList,
  toNewExpense,
  toUpdatedExpense,
  type Expense,
} from "../../domain";
import {
  useExpenseActions,
  useExpenseDateRange,
  useExpenseList,
} from "../../hooks";
import type { ExpenseRepository } from "../../repositories";
import {
  useExpenseDayDetail,
  useExpenseEditor,
  useExpenseMonthNavigation,
  useExpenseSearch,
  useExpenseSheets,
} from "./hooks";

export function useExpenseListViewModel(
  repository: ExpenseRepository,
  feedback: Feedback,
) {
  const editor = useExpenseEditor();
  const {
    mainSheetIndex,
    dayDetailSheetIndex,
    openSheet,
    openDayDetailSheet,
    setMainSheetIndex,
    setDayDetailSheetIndex,
  } = useExpenseSheets();
  const { dateRange, setDateRange } = useExpenseDateRange();
  const expenseList = useExpenseList(repository, dateRange);
  const expenseActions = useExpenseActions(repository);

  const dayDetail = useExpenseDayDetail({
    repository,
    openDayDetailSheet,
    openEditorSheet: openSheet,
    setExpenseDate: editor.setExpenseDate,
  });

  const { searchQuery, setSearchQuery } = useExpenseSearch({
    search: expenseList.search,
    dateRangeStart: dateRange.start,
    dateRangeEnd: dateRange.end,
  });

  const monthNavigation = useExpenseMonthNavigation({
    dateRange,
    setDateRange,
  });

  const { groupedExpenses, stickyIndices } = useMemo(
    () => selectExpenseList(expenseList.visibleExpenses),
    [expenseList.visibleExpenses],
  );

  // Metrics depend on today's date even when the month's expenses do not change.
  const todayKey = dayjs().format("YYYY-MM-DD");
  const dashboard = useMemo(
    () =>
      selectExpenseDashboard(
        expenseList.allMonthExpenses,
        dateRange,
        dayjs(todayKey),
      ),
    [dateRange, expenseList.allMonthExpenses, todayKey],
  );

  async function saveExpense() {
    const {
      amount: rawAmount,
      name: rawName,
      date: rawDate,
    } = editor.form.getValues();
    const values = {
      name: rawName,
      amount: rawAmount,
      date: dayjs(rawDate).toISOString(),
    };

    if (editor.editedItem) {
      await expenseActions.update(
        toUpdatedExpense(editor.editedItem, values, editor.isKUom),
      );
    } else {
      await expenseActions.create(toNewExpense(values, editor.isKUom));
    }
    void feedback.haptic();
  }

  async function removeItem(item: Expense) {
    try {
      await expenseActions.remove(item);
    } catch {
      // Error sudah disimpan oleh useExpenseActions.actionError.
    }
  }

  function editItem(item: Expense) {
    editor.editExpense(item);
    openSheet();
  }

  function openNewSheet() {
    editor.setExpenseDate(dayjs().toISOString());
    openSheet();
  }

  function confirmDateSelection(date: Date) {
    editor.setExpenseDate(dayjs(date).format());
    editor.setIsDatePickerOpen(false);
  }

  return {
    actionError: expenseActions.actionError,
    removeItem,
    list: {
      groupedExpenses,
      stickyIndices,
      loadError: expenseList.loadError,
      isLoading: expenseList.isLoading,
      refetch: expenseList.refetch,
    },
    dashboard: {
      stats: dashboard.stats,
      chartPoints: dashboard.chartPoints,
      dateRange,
      navigation: monthNavigation,
    },
    editor: {
      form: editor.form,
      isKUom: editor.isKUom,
      toggleIsKUom: editor.toggleIsKUom,
      editedItem: editor.editedItem,
      isDatePickerOpen: editor.isDatePickerOpen,
      mainSheetIndex,
      setMainSheetIndex,
      openDatePicker: () => editor.setIsDatePickerOpen(true),
      closeDatePicker: () => editor.setIsDatePickerOpen(false),
      confirmDateSelection,
      resetEditor: editor.resetEditor,
      saveExpense,
      editItem,
      openNewSheet,
    },
    dayDetail: {
      dayDetailSheetIndex,
      setDayDetailSheetIndex,
      openedDayDetail: dayDetail.openedDayDetail,
      expenses: dayDetail.expenses,
      totalAmount: dayDetail.totalAmount,
      isLoading: dayDetail.isLoading,
      loadError: dayDetail.loadError,
      handleSectionHeaderListPress: dayDetail.handleSectionHeaderListPress,
      handleAddButtonPressOnDayDetailSheet:
        dayDetail.handleAddButtonPressOnDayDetailSheet,
    },
    search: {
      query: searchQuery,
      setQuery: setSearchQuery,
    },
  };
}
