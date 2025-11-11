import dayjs from "dayjs";
import localizedFormat from "dayjs/plugin/localizedFormat";
dayjs.extend(localizedFormat);

export function useItemViewModel() {
  function getFormattedDate(dateStr: string) {
    if (dayjs(dateStr).isSame(new Date(), "day")) {
      return `Hari ini, ${dayjs(dateStr).format("HH:mm")}`;
    }
    if (dayjs(dateStr).isBefore(new Date(), "day")) {
      return `Kemarin, ${dayjs(dateStr).format("HH:mm")}`;
    }
    if (dayjs(dateStr).isAfter(new Date(), "day")) {
      return `Besok, ${dayjs(dateStr).format("HH:mm")}`;
    }

    return dayjs(dateStr).format("lll");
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
