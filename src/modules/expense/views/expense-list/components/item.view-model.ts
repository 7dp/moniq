import { getFriendlyDay } from "@/modules/expense/utils";
import dayjs from "dayjs";
import localizedFormat from "dayjs/plugin/localizedFormat";
dayjs.extend(localizedFormat);

export function useItemViewModel() {
  function getFormattedDate(dateStr: string) {
    const date = dayjs(dateStr);
    const today = dayjs();
    const diff = date.startOf("day").diff(today.startOf("day"), "day");
    const label = getFriendlyDay(diff);
    if (label) {
      return `${label}, ${date.format("HH:mm")}`;
    }
    return date.format("dddd D MMM, HH:mm");
  }

  function getFormattedAmount(amount: number) {
    return Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(amount);
  }

  return {
    getFormattedDate,
    getFormattedAmount,
  };
}
