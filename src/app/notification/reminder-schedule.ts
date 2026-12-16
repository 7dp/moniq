import type { Dayjs } from "dayjs";

export const reminders = [
  {
    id: "expense-morning-reminder",
    hour: 9,
    title: "Jangan lupa catat pengeluaranmu hari ini",
    body: "Selamat pagi! Catat pengeluaranmu agar keuangan tetap terkontrol.",
  },
  {
    id: "expense-evening-reminder",
    hour: 21,
    title: "Jangan lupa catat pengeluaranmu hari ini",
    body: "Sebelum istirahat, yuk cek pengeluaran hari ini.",
  },
] as const;

export function nextReminderTimestamp(now: Dayjs, hour: number): number {
  let target = now.hour(hour).minute(0).second(0).millisecond(0);
  if (!target.isAfter(now)) target = target.add(1, "day");
  return target.valueOf();
}
