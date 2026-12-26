import type { Transaction } from "@op-engineering/op-sqlite";
import { parseExpenseDate } from "../../domain";

export const NORMALIZE_EXPENSE_DATES_VERSION = 2;
export const NORMALIZE_EXPENSE_DATES_NAME = "normalize_expense_dates";

/**
 * Imported rows used to keep whatever date text the file contained (offsets
 * included). Rewrite them to the canonical UTC form so range queries compare
 * the same instant everywhere. Date-only rows become local midnight on this
 * device, matching how such a value is imported today.
 */
export async function normalizeExpenseDates(tx: Transaction) {
  const result = await tx.execute("SELECT id, date FROM expenses");
  const rows = result.rows as { id: number; date: string }[];

  for (const row of rows) {
    const canonical = parseExpenseDate(row.date);
    if (!canonical || canonical === row.date) continue;
    await tx.execute("UPDATE expenses SET date = ? WHERE id = ?", [
      canonical,
      row.id,
    ]);
  }
}
