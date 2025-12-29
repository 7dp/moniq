export function getFriendlyDay(diff: number) {
  if (diff === 0) return "Hari ini";
  if (diff === -1) return "Kemarin";
  if (diff === -2) return "Kemarin lusa";
  if (diff === -7) return "Seminggu lalu";
  if (diff === 1) return "Besok";
  if (diff === 2) return "Lusa";
  return null;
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
