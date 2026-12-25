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
  return `Rp${Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount)}`;
}

export function getFormatShortID(num: number) {
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(num % 1_000_000 ? 1 : 0)}jt`;
  }
  if (num >= 1_000) {
    return `${(num / 1_000).toFixed()}k`;
  }
  return `${Math.round(num)}`;
}
