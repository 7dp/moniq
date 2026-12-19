import { act, renderHook } from "@testing-library/react-native";
import dayjs from "dayjs";
import { useState } from "react";
import { useExpenseMonthNavigation } from "../useExpenseMonthNavigation";

const january = {
  start: dayjs("2026-01-01").startOf("month").toISOString(),
  end: dayjs("2026-01-01").endOf("month").toISOString(),
};

describe("expense month navigation", () => {
  it("moves both date boundaries to the next calendar month", () => {
    // Arrange
    const { result } = renderHook(() => {
      const [dateRange, setDateRange] = useState(january);
      return {
        dateRange,
        navigation: useExpenseMonthNavigation({ dateRange, setDateRange }),
      };
    });
    // Act
    act(() => result.current.navigation.handleChangeMonth("next"));
    // Assert
    expect(dayjs(result.current.dateRange.start).format("YYYY-MM-DD")).toBe(
      "2026-02-01",
    );
    expect(dayjs(result.current.dateRange.end).format("YYYY-MM-DD")).toBe(
      "2026-02-28",
    );
  });
});
