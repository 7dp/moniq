import dayjs, { Dayjs } from "dayjs";
import type {
  ExpenseChatDraft,
  ExpenseChatValidation,
} from "./expense-chat.types";

type AmountInfo = {
  match: string | null;
  value: number | null;
};

type DateInfo = {
  explicit: boolean;
  explicitDay: boolean;
  matchedPhrases: string[];
  matchedTimes: string[];
  value: string;
};

const AMOUNT_PATTERNS = [
  /(?:rp\.?\s*)?(\d+(?:[.,]\d+)?|\d{1,3}(?:[.,]\d{3})+)\s*(rb|ribu|k)\b/i,
  /(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+|\d+)\b/i,
];

const DATE_PATTERNS = [
  /\bhari ini\b/i,
  /\bkemarin\b/i,
  /\btadi pagi\b/i,
  /\btadi siang\b/i,
  /\btadi malam\b/i,
];

const TIME_PATTERNS = [
  /\b(?:jam|at)\s*([01]?\d|2[0-3])[.:]([0-5]\d)\b/i,
  /\b([01]?\d|2[0-3])[.:]([0-5]\d)\b/,
];

export const DEFAULT_DATE_NOTE =
  "Tanggal tidak disebut, jadi aku pakai waktu sekarang.";
const MISSING_NAME_NOTE = "Nama expense belum kebaca.";
const MISSING_AMOUNT_NOTE = "Nominal expense belum kebaca.";

function normalizeWhitespace(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parseAmountValue(rawAmount: string, suffix?: string) {
  if (suffix) {
    const normalized = rawAmount.replace(",", ".");
    const parsed = parseFloat(normalized);

    if (Number.isNaN(parsed)) return null;
    return Math.round(parsed * 1000);
  }

  const digitsOnly = rawAmount.replace(/[.,]/g, "");
  const parsed = parseInt(digitsOnly, 10);
  return Number.isNaN(parsed) ? null : parsed;
}

function extractAmountInfo(message: string): AmountInfo {
  for (const pattern of AMOUNT_PATTERNS) {
    const match = message.match(pattern);
    if (!match) continue;

    const suffix = match[2]?.toLowerCase();
    const value = parseAmountValue(match[1], suffix);
    if (value === null) continue;

    return {
      match: match[0],
      value,
    };
  }

  return { match: null, value: null };
}

function extractDateInfo(message: string, now: Dayjs): DateInfo {
  let date = now;
  let explicit = false;
  let explicitDay = false;
  const matchedPhrases: string[] = [];
  const matchedTimes: string[] = [];
  const lowerMessage = message.toLowerCase();

  if (/\bkemarin\b/i.test(lowerMessage)) {
    explicit = true;
    explicitDay = true;
    matchedPhrases.push("kemarin");
    date = date.subtract(1, "day");
  } else if (/\bhari ini\b/i.test(lowerMessage)) {
    explicit = true;
    explicitDay = true;
    matchedPhrases.push("hari ini");
  }

  if (/\btadi pagi\b/i.test(lowerMessage)) {
    explicit = true;
    explicitDay = true;
    matchedPhrases.push("tadi pagi");
    date = date.hour(9).minute(0).second(0).millisecond(0);
  }

  if (/\btadi siang\b/i.test(lowerMessage)) {
    explicit = true;
    explicitDay = true;
    matchedPhrases.push("tadi siang");
    date = date.hour(13).minute(0).second(0).millisecond(0);
  }

  if (/\btadi malam\b/i.test(lowerMessage)) {
    explicit = true;
    explicitDay = true;
    matchedPhrases.push("tadi malam");
    date = date.hour(20).minute(0).second(0).millisecond(0);
  }

  for (const pattern of TIME_PATTERNS) {
    const match = message.match(pattern);
    if (!match) continue;

    const hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);

    date = date.hour(hours).minute(minutes).second(0).millisecond(0);
    explicit = true;
    matchedTimes.push(match[0]);
    break;
  }

  return {
    explicit,
    explicitDay,
    matchedPhrases,
    matchedTimes,
    value: date.toISOString(),
  };
}

function inferName(
  message: string,
  amountInfo: AmountInfo,
  dateInfo: DateInfo,
) {
  let value = message;

  if (amountInfo.match) {
    value = value.replace(new RegExp(escapeRegex(amountInfo.match), "i"), " ");
  }

  for (const phrase of dateInfo.matchedPhrases) {
    value = value.replace(new RegExp(escapeRegex(phrase), "i"), " ");
  }

  for (const time of dateInfo.matchedTimes) {
    value = value.replace(new RegExp(escapeRegex(time), "i"), " ");
  }

  for (const pattern of DATE_PATTERNS) {
    value = value.replace(pattern, " ");
  }

  value = value
    .replace(/[,:;!?]/g, " ")
    .replace(/\b(jam|at)\b/gi, " ")
    .replace(/\b(rp|idr)\b/gi, " ");

  return normalizeWhitespace(value);
}

export function parseAmount(message: string): number | null {
  return extractAmountInfo(normalizeWhitespace(message)).value;
}

export function parseDate(message: string, now = dayjs()): string {
  return extractDateInfo(normalizeWhitespace(message), now).value;
}

export function buildDraft(message: string, now = dayjs()): ExpenseChatDraft {
  const rawMessage = normalizeWhitespace(message);
  const dateInfo = extractDateInfo(rawMessage, now);
  let amountTarget = rawMessage;

  for (const phrase of [...dateInfo.matchedPhrases, ...dateInfo.matchedTimes]) {
    amountTarget = amountTarget.replace(
      new RegExp(escapeRegex(phrase), "i"),
      " ",
    );
  }

  const amountInfo = extractAmountInfo(normalizeWhitespace(amountTarget));
  const name = inferName(rawMessage, amountInfo, dateInfo);
  const amount = amountInfo.value?.toString() ?? "";
  const missingFields: ExpenseChatDraft["missingFields"] = [];
  const parseNotes: string[] = [];

  if (!name) {
    missingFields.push("name");
    parseNotes.push(MISSING_NAME_NOTE);
  }

  if (amountInfo.value === null) {
    missingFields.push("amount");
    parseNotes.push(MISSING_AMOUNT_NOTE);
  }

  if (!dateInfo.explicitDay) {
    parseNotes.push(DEFAULT_DATE_NOTE);
  }

  return {
    rawMessage,
    name,
    amount,
    date: dateInfo.value,
    missingFields,
    parseNotes,
  };
}

export function parseExpenseMessage(
  message: string,
  now = dayjs(),
): ExpenseChatDraft {
  return buildDraft(message, now);
}

export function validateDraft(
  draft: ExpenseChatDraft,
  now = dayjs(),
): ExpenseChatValidation {
  const name = normalizeWhitespace(draft.name);
  const amountValue = parseAmount(draft.amount);
  const parseNotes: string[] = [];
  const missingFields: ExpenseChatDraft["missingFields"] = [];
  const parsedDate = dayjs(draft.date);

  if (!name) {
    missingFields.push("name");
    parseNotes.push("Nama expense wajib diisi.");
  }

  if (amountValue === null) {
    missingFields.push("amount");
    parseNotes.push("Nominal harus berupa angka yang valid.");
  }

  const date = parsedDate.isValid()
    ? parsedDate.toISOString()
    : now.toISOString();

  if (!parsedDate.isValid()) {
    parseNotes.push("Tanggal tidak valid, cek lagi sebelum simpan.");
  }

  return {
    isValid: missingFields.length === 0 && parsedDate.isValid(),
    missingFields,
    parseNotes,
    normalizedDraft: {
      rawMessage: normalizeWhitespace(draft.rawMessage),
      name,
      amount: amountValue?.toString() ?? normalizeWhitespace(draft.amount),
      date,
      missingFields,
      parseNotes,
    },
  };
}
