import dayjs, { type Dayjs } from "dayjs";
import type { Dispatch, SetStateAction } from "react";
import { DAY_IN_A_WEEK, type ExpenseDateRange } from "../../../domain";

type Params = {
  dateRange: ExpenseDateRange;
  setDateRange: Dispatch<SetStateAction<ExpenseDateRange>>;
};

export function useExpenseMonthNavigation({ dateRange, setDateRange }: Params) {
  function getWeekOfMonth(date: Dayjs = dayjs()) {
    return Math.ceil(date.date() / DAY_IN_A_WEEK);
  }

  function getDayOfMonth(date: Dayjs = dayjs()) {
    return date.date();
  }

  function handleChangeMonth(direction: "prev" | "next") {
    const offset = direction === "prev" ? -1 : 1;

    setDateRange((previous) => ({
      start: dayjs(previous.start)
        .add(offset, "month")
        .startOf("month")
        .toISOString(),
      end: dayjs(previous.end)
        .add(offset, "month")
        .endOf("month")
        .toISOString(),
    }));
  }

  function backToCurrentMonth() {
    const currentDate = dayjs();

    setDateRange({
      start: currentDate.startOf("month").toISOString(),
      end: currentDate.endOf("month").toISOString(),
    });
  }

  function getMonthTitle() {
    const isCurrentYear = dayjs(dateRange.start).isSame(dayjs(), "year");

    return dayjs(dateRange.start).format(isCurrentYear ? "MMMM" : "MMMM YYYY");
  }

  function shouldShowWeekNumber() {
    return dayjs(dateRange.start).isSame(dayjs(), "month");
  }

  function isCurrentMonth() {
    return dayjs(dateRange.start).isSame(dayjs(), "month");
  }

  return {
    getWeekOfMonth,
    getDayOfMonth,
    handleChangeMonth,
    backToCurrentMonth,
    getMonthTitle,
    shouldShowWeekNumber,
    isCurrentMonth,
  };
}

export type ExpenseMonthNavigation = ReturnType<
  typeof useExpenseMonthNavigation
>;
