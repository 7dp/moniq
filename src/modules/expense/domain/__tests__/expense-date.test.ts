import { normalizeExpenseDate, parseExpenseDate } from "../expense-date";

describe("expense dates", () => {
  it("converts timestamps with an offset to the same UTC instant", () => {
    expect(parseExpenseDate("2026-12-02T23:30:00+07:00")).toBe(
      "2026-12-02T16:30:00.000Z",
    );
    expect(parseExpenseDate("2026-12-02T18:00:00-05:00")).toBe(
      "2026-12-02T23:00:00.000Z",
    );
  });

  it("keeps canonical timestamps and pads fractional seconds", () => {
    expect(parseExpenseDate("2026-12-24T10:20:00.000Z")).toBe(
      "2026-12-24T10:20:00.000Z",
    );
    expect(parseExpenseDate("2026-12-24T10:20:00.1Z")).toBe(
      "2026-12-24T10:20:00.100Z",
    );
  });

  it("treats a date-only value as local midnight", () => {
    // Test scripts pin TZ to Asia/Jakarta.
    expect(parseExpenseDate("2026-12-02")).toBe("2026-12-01T17:00:00.000Z");
  });

  it("rejects impossible dates and non-ISO input", () => {
    expect(parseExpenseDate("2026-02-30")).toBeNull();
    expect(parseExpenseDate("2026-02-30T10:00:00Z")).toBeNull();
    expect(parseExpenseDate("2026-12-02T10:00:00")).toBeNull();
    expect(parseExpenseDate("02/12/2026")).toBeNull();
    expect(parseExpenseDate("")).toBeNull();
  });

  it("normalizeExpenseDate returns canonical values and throws on invalid input", () => {
    expect(normalizeExpenseDate("2026-12-02T23:30:00+07:00")).toBe(
      "2026-12-02T16:30:00.000Z",
    );
    expect(() => normalizeExpenseDate("2026-02-30")).toThrow(
      "Tanggal tidak valid",
    );
  });
});
