import dayjs from "dayjs";
import { nextReminderTimestamp } from "../reminder-schedule";

it("schedules today's reminder before its hour and tomorrow's at or after that hour", () => {
  // Arrange
  const morning = dayjs("2026-12-20").hour(8).minute(59);
  const exactHour = morning.hour(9).minute(0);

  // Act
  const before = nextReminderTimestamp(morning, 9);
  const atHour = nextReminderTimestamp(exactHour, 9);

  // Assert
  expect(before).toBe(exactHour.valueOf());
  expect(atHour).toBe(exactHour.add(1, "day").valueOf());
});
