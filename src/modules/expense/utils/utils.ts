import dayjs from "dayjs";

export function getFriendlyDay(date: dayjs.Dayjs): string {
  const today = dayjs();
  const diff = date.startOf("day").diff(today.startOf("day"), "day");

  if (diff === 0) return `hari ini, ${date.format("dddd D MMM")}`.toLowerCase();
  if (diff === -1) return `kemarin, ${date.format("dddd D MMM")}`.toLowerCase();
  if (diff === -7)
    return `minggu lalu, ${date.format("dddd D MMM")}`.toLowerCase();
  if (diff === 1) return `besok, ${date.format("dddd D MMM")}`.toLowerCase();

  return date.format("dddd D MMM").toLowerCase();
}

export function getFriendlyDateLabel(dateStr: string) {
  const date = dayjs(dateStr);

  return `${getFriendlyDay(date).split(",").at(0)?.trim()}, ${date.format(
    "HH:mm",
  )}`;
}

export function getFormattedAmount(amount: number) {
  return Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(amount);
}

export function getFormatShortID(num: number) {
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(num % 1_000_000 ? 1 : 0)}jt`;
  }
  if (num >= 1_000) {
    return `${(num / 1_000).toFixed()}k`;
  }
  return `${num}`;
}

export const DAY_IN_A_WEEK = 7;

/**
 * Current week (Mon–Sun), UTC ISO string
 */
// export function getCurrentWeekRange() {
//   const start = dayjs().tz(TZ).startOf("isoWeek").utc().toISOString();
//   const end = dayjs().tz(TZ).endOf("isoWeek").utc().toISOString();

//   return { start, end };
// }

// export function getWeekOfMonthUsingDuration(date = dayjs()) {
//   const startOfMonth = date.startOf("month");
//   const diffDays = date.diff(startOfMonth, "day") + 1;
//   const val = Math.ceil(dayjs.duration(diffDays, "days").weeks());
//   console.log(val);
//   return val;
// }
