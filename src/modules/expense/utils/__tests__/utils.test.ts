import dayjs from "dayjs";
import {
  DAY_IN_A_WEEK,
  getFormatShortID,
  getFormattedAmount,
  getFriendlyDay,
} from "../utils";

describe("expense utils", () => {
  const today = dayjs("2026-07-06T10:00:00.000");

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(today.toDate());
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it.each([
    [today, "hari ini, monday 6 jul"],
    [today.subtract(1, "day"), "kemarin, sunday 5 jul"],
    [today.subtract(2, "day"), "saturday 4 jul"],
    [today.subtract(7, "day"), "minggu lalu, monday 29 jun"],
    [today.add(1, "day"), "besok, tuesday 7 jul"],
    [today.add(2, "day"), "wednesday 8 jul"],
  ])("formats relative day labels", (date, expected) => {
    expect(getFriendlyDay(date)).toBe(expected);
  });

  it("falls back to the weekday label outside the relative window", () => {
    expect(getFriendlyDay(today.subtract(3, "day"))).toBe("friday 3 jul");
  });

  it("formats IDR amounts without fractional digits", () => {
    expect(getFormattedAmount(12500)).toMatch(/^Rp\s12\.500$/);
  });

  it.each([
    [950, "950"],
    [1_000, "1k"],
    [12_500, "13k"],
    [1_000_000, "1jt"],
    [1_250_000, "1.3jt"],
  ])("formats compact Indonesian numbers", (value, expected) => {
    expect(getFormatShortID(value)).toBe(expected);
  });

  it("exports the number of days in a week", () => {
    expect(DAY_IN_A_WEEK).toBe(7);
  });
});
