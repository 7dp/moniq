import dayjs from "dayjs";
import { useState } from "react";
import type { ExpenseDateRange } from "../domain";

export function useExpenseDateRange() {
  const [dateRange, setDateRange] = useState<ExpenseDateRange>(() => ({
    start: dayjs().startOf("month").toISOString(),
    end: dayjs().endOf("month").toISOString(),
  }));

  return { dateRange, setDateRange };
}
