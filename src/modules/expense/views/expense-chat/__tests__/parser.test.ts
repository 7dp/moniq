import dayjs from "dayjs";
import {
  parseAmount,
  parseExpenseMessage,
  validateDraft,
} from "../../../domain/expense-chat.parser";

describe("expense-chat parser", () => {
  const now = dayjs("2026-04-23T10:15:00.000Z");

  it("parses a compact thousand amount", () => {
    const draft = parseExpenseMessage("kopi 25rb", now);

    expect(draft.name).toBe("kopi");
    expect(draft.amount).toBe("25000");
  });

  it("parses a relative day amount", () => {
    const draft = parseExpenseMessage("makan siang 45 ribu kemarin", now);

    expect(draft.name).toBe("makan siang");
    expect(draft.amount).toBe("45000");
    expect(dayjs(draft.date).toISOString()).toBe(
      dayjs("2026-04-22T10:15:00.000Z").toISOString()
    );
  });

  it("parses time-of-day phrases", () => {
    const draft = parseExpenseMessage("grab 18k tadi pagi", now);

    expect(draft.name).toBe("grab");
    expect(draft.amount).toBe("18000");
    expect(dayjs(draft.date).hour()).toBe(9);
  });

  it("marks missing name when only amount is provided", () => {
    const draft = parseExpenseMessage("25rb", now);

    expect(draft.missingFields).toContain("name");
  });

  it("marks missing amount when only name is provided", () => {
    const draft = parseExpenseMessage("kopi", now);

    expect(draft.missingFields).toContain("amount");
  });

  it("parses prefixed rupiah amounts", () => {
    expect(parseAmount("Rp 20.000 kopi")).toBe(20000);
  });

  it("parses an exact time after a time-of-day phrase", () => {
    const draft = parseExpenseMessage("grab 18k tadi pagi jam 09.32", now);

    expect(draft.name).toBe("grab");
    expect(draft.amount).toBe("18000");
    expect(dayjs(draft.date).hour()).toBe(9);
    expect(dayjs(draft.date).minute()).toBe(32);
  });

  it("parses time before amount", () => {
    const draft = parseExpenseMessage("makan siang jam 13.09 18rb", now);

    expect(draft.name).toBe("makan siang");
    expect(draft.amount).toBe("18000");
    expect(dayjs(draft.date).hour()).toBe(13);
    expect(dayjs(draft.date).minute()).toBe(9);
  });

  it("parses decimal thousand amounts with at time syntax", () => {
    const draft = parseExpenseMessage("grab pulang 8.5K at 18.00", now);

    expect(draft.name).toBe("grab pulang");
    expect(draft.amount).toBe("8500");
    expect(dayjs(draft.date).hour()).toBe(18);
    expect(dayjs(draft.date).minute()).toBe(0);
  });

  it("parses decimal thousand amounts with jam time syntax", () => {
    const draft = parseExpenseMessage("grab pulang 8.5K jam 18.00", now);

    expect(draft.name).toBe("grab pulang");
    expect(draft.amount).toBe("8500");
    expect(dayjs(draft.date).hour()).toBe(18);
    expect(dayjs(draft.date).minute()).toBe(0);
  });

  it("parses decimal rb amounts with standalone time", () => {
    const draft = parseExpenseMessage("grab pulang 8.5rb 18.00", now);

    expect(draft.name).toBe("grab pulang");
    expect(draft.amount).toBe("8500");
    expect(dayjs(draft.date).hour()).toBe(18);
    expect(dayjs(draft.date).minute()).toBe(0);
  });

  it("rejects invalid edited drafts", () => {
    const validation = validateDraft({
      rawMessage: "kopi",
      name: "kopi",
      amount: "dua puluh ribu",
      date: "invalid-date",
      missingFields: [],
      parseNotes: [],
    });

    expect(validation.isValid).toBe(false);
    expect(validation.missingFields).toContain("amount");
    expect(validation.parseNotes).toContain(
      "Tanggal tidak valid, cek lagi sebelum simpan."
    );
  });
});
