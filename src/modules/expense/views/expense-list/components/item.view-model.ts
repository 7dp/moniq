import dayjs from "dayjs";
import localizedFormat from "dayjs/plugin/localizedFormat";
dayjs.extend(localizedFormat);

export function useItemViewModel() {
  function getFormattedDate(dateStr: string) {
    const date = dayjs(dateStr);
    return date.format("HH:mm").toLowerCase();
  }

  return {
    getFormattedDate,
  };
}
