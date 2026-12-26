import dayjs from "dayjs";
import { useMemo, useState } from "react";
import { useExpenseDayDetails } from "../../../hooks";
import type { ExpenseListGroupHeader } from "../../../domain";
import type { ExpenseReader } from "../../../repositories";

type Params = {
  repository: ExpenseReader;
  openDayDetailSheet: () => void;
  openEditorSheet: () => void;
  setExpenseDate: (date: string) => void;
};

export function useExpenseDayDetail({
  repository,
  openDayDetailSheet,
  openEditorSheet,
  setExpenseDate,
}: Params) {
  const [openedDayDetail, setOpenedDayDetail] =
    useState<ExpenseListGroupHeader | null>(null);
  const dayDetails = useExpenseDayDetails(repository);

  async function handleSectionHeaderListPress(item: ExpenseListGroupHeader) {
    openDayDetailSheet();
    setOpenedDayDetail(item);
    await dayDetails.loadByDate(dayjs(item.date));
  }

  function handleAddButtonPressOnDayDetailSheet() {
    openEditorSheet();
    if (openedDayDetail?.date) {
      const now = dayjs();
      const date = dayjs(openedDayDetail.date)
        .hour(now.hour())
        .minute(now.minute())
        .second(now.second())
        .millisecond(now.millisecond())
        .toISOString();
      setExpenseDate(date);
    }
  }

  const totalAmount = useMemo(
    () => dayDetails.expenses.reduce((sum, item) => sum + item.amount, 0),
    [dayDetails.expenses],
  );

  return {
    openedDayDetail,
    handleSectionHeaderListPress,
    handleAddButtonPressOnDayDetailSheet,
    expenses: dayDetails.expenses,
    totalAmount,
    loadError: dayDetails.loadError,
    isLoading: dayDetails.isLoading,
  };
}
