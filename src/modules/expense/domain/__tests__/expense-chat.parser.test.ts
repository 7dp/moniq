import dayjs from "dayjs";
import {
  buildDraft,
  parseAmount,
  parseDate,
  validateDraft,
} from "../expense-chat.parser";

describe("expense chat parser", () => {
  const now = dayjs("2026-01-15T12:00:00");

  it("extracts the amount and defaults the date when no day is supplied", () => {
    // Arrange
    const message = "kopi 25 ribu";
    // Act
    const draft = buildDraft(message, now);
    // Assert
    expect(draft).toMatchObject({
      name: "kopi",
      amount: "25000",
      missingFields: [],
    });
    expect(draft.date).toBe(now.toISOString());
  });

  it("reports missing values and rejects an incomplete draft", () => {
    // Arrange
    const draft = buildDraft("", now);
    // Act
    const result = validateDraft(draft, now);
    // Assert
    expect(draft.missingFields).toEqual(["name", "amount"]);
    expect(result.isValid).toBe(false);
    expect(result.missingFields).toEqual(["name", "amount"]);
  });

  it("normalizes valid draft fields and rejects invalid dates", () => {
    // Arrange
    const draft = {
      rawMessage: "  kopi  ",
      name: "  Kopi  ",
      amount: "25000",
      date: now.toISOString(),
      missingFields: [] as ("name" | "amount")[],
      parseNotes: [],
    };
    // Act
    const valid = validateDraft(draft, now);
    const invalid = validateDraft({ ...draft, date: "invalid-date" }, now);
    // Assert
    expect(valid).toMatchObject({
      isValid: true,
      normalizedDraft: { name: "Kopi", amount: "25000" },
    });
    expect(invalid.isValid).toBe(false);
    expect(invalid.normalizedDraft.date).toBe(now.toISOString());
  });

  it("parses standalone amounts and dates consistently", () => {
    // Arrange
    const amountInput = "25 ribu";
    const dateInput = "hari ini";
    // Act
    const amount = parseAmount(amountInput);
    const date = parseDate(dateInput, now);
    // Assert
    expect(amount).toBe(25000);
    expect(date).toBe(now.toISOString());
  });
});
