import type { Expense } from "./expense";
import { MAX_EXPENSE_NAME_LENGTH } from "./expense.constants";

export const MAX_FILE_BYTES = 12_000_000;
export const MAX_RECORDS = 20_000;
const HEADER = "date,type,name,amount,category,payment_method";
const CATEGORIES = [
  "Makan/minum",
  "Transport",
  "Tagihan",
  "Belanja",
  "Lifestyle",
  "Lainnya",
];
const METHODS = ["Cash", "GoPay", "ShopeePay", "Livin"];

function utf8Size(value: string) {
  let size = 0;
  for (const character of value) {
    const code = character.codePointAt(0)!;
    size += code <= 0x7f ? 1 : code <= 0x7ff ? 2 : code <= 0xffff ? 3 : 4;
    if (size > MAX_FILE_BYTES) return size;
  }
  return size;
}

export type ImportPreview =
  | { kind: "csv"; expenses: Omit<Expense, "id">[]; errors: string[] }
  | { kind: "json"; expenses: Expense[]; errors: string[] };

function validDate(value: string) {
  const day = value.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(`${day}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== day)
    return false;
  if (value.length === 10) return true;
  return (
    /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(
      value,
    ) && !Number.isNaN(Date.parse(value))
  );
}

function validate(value: unknown, idRequired: boolean): string | null {
  if (!value || typeof value !== "object") return "record bukan objek";
  const e = value as Record<string, unknown>;
  if (idRequired && (!Number.isSafeInteger(e.id) || (e.id as number) <= 0))
    return "ID tidak valid";
  if (typeof e.date !== "string" || !validDate(e.date))
    return "tanggal tidak valid";
  if (e.type !== "expense" && e.type !== "income") return "tipe tidak valid";
  if (
    typeof e.name !== "string" ||
    !e.name.trim() ||
    e.name.length > MAX_EXPENSE_NAME_LENGTH
  )
    return "nama tidak valid";
  if (!Number.isSafeInteger(e.amount) || (e.amount as number) <= 0)
    return "nominal tidak valid";
  if (!CATEGORIES.includes(e.category as string)) return "kategori tidak valid";
  if (!METHODS.includes(e.paymentMethod as string))
    return "metode bayar tidak valid";
  return null;
}

function csvCell(value: string) {
  const safe = /^[=+\-@']/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function exportCsv(expenses: Expense[]) {
  return (
    [
      HEADER,
      ...expenses.map((e) =>
        [e.date, e.type, e.name, String(e.amount), e.category, e.paymentMethod]
          .map(csvCell)
          .join(","),
      ),
    ].join("\r\n") + "\r\n"
  );
}

export function exportJson(
  expenses: Expense[],
  exportedAt = new Date().toISOString(),
) {
  return JSON.stringify(
    { format: "moniq-expenses", version: 1, exportedAt, expenses },
    null,
    2,
  );
}

export function prepareExpenseExport(
  expenses: Expense[],
  kind: "csv" | "json",
) {
  if (expenses.length > MAX_RECORDS)
    throw new Error("Export melebihi 20.000 transaksi. File belum disimpan.");

  for (const expense of expenses) {
    const error = validate(expense, kind === "json");
    if (error)
      throw new Error(
        `Transaksi ${expense.id}: ${error}. File belum disimpan.`,
      );
  }

  const content = kind === "csv" ? exportCsv(expenses) : exportJson(expenses);
  if (utf8Size(content) > MAX_FILE_BYTES)
    throw new Error("Export melebihi 12 MB. File belum disimpan.");

  return content;
}

type CsvRow = { columns: string[]; line: number };

function parseRows(input: string): { rows: CsvRow[]; error?: string } {
  const rows: CsvRow[] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  let afterQuote = false;
  let line = 1;
  let rowLine = 1;
  for (let i = 0; i < input.length; i++) {
    const c = input[i];
    if (quoted) {
      if (c === '"' && input[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') {
        quoted = false;
        afterQuote = true;
      } else {
        cell += c;
        if (c === "\r" || (c === "\n" && input[i - 1] !== "\r")) line++;
      }
    } else if (afterQuote) {
      if (c === "," || c === "\n" || c === "\r") {
        afterQuote = false;
        i--;
      } else
        return { rows, error: `Baris ${line}: karakter setelah tanda kutip` };
    } else if (c === '"') {
      if (cell)
        return { rows, error: `Baris ${line}: tanda kutip tidak valid` };
      quoted = true;
    } else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && input[i + 1] === "\n") i++;
      row.push(cell);
      rows.push({ columns: row, line: rowLine });
      row = [];
      cell = "";
      line++;
      rowLine = line;
    } else cell += c;
  }
  if (quoted)
    return { rows, error: `Baris ${rowLine}: tanda kutip tidak ditutup` };
  if (cell || row.length || afterQuote) {
    row.push(cell);
    rows.push({ columns: row, line: rowLine });
  }
  return { rows };
}

export function parseImport(text: string, kind: "csv" | "json"): ImportPreview {
  if (utf8Size(text) > MAX_FILE_BYTES)
    return {
      kind,
      expenses: [],
      errors: ["file melebihi 12 MB"],
    } as ImportPreview;
  if (kind === "json") {
    let data: unknown;
    try {
      data = JSON.parse(text.replace(/^\uFEFF/, ""));
    } catch {
      return { kind, expenses: [], errors: ["JSON tidak valid"] };
    }
    if (!data || typeof data !== "object")
      return { kind, expenses: [], errors: ["format backup tidak valid"] };
    const backup = data as Record<string, unknown>;
    if (
      backup.format !== "moniq-expenses" ||
      backup.version !== 1 ||
      !Array.isArray(backup.expenses)
    )
      return {
        kind,
        expenses: [],
        errors: ["format atau versi backup tidak didukung"],
      };
    if (backup.expenses.length > MAX_RECORDS)
      return {
        kind,
        expenses: [],
        errors: ["File melebihi batas 20.000 transaksi"],
      };
    const errors: string[] = [];
    const ids = new Set<number>();
    backup.expenses.forEach((e, i) => {
      const error = validate(e, true);
      if (error) errors.push(`Record ${i + 1}: ${error}`);
      else if (ids.has(e.id)) errors.push(`Record ${i + 1}: ID duplikat`);
      else ids.add(e.id);
    });
    if (!backup.expenses.length)
      errors.push("backup kosong tidak dapat mengganti data");
    return {
      kind,
      expenses: errors.length ? [] : (backup.expenses as Expense[]),
      errors,
    };
  }
  const parsed = parseRows(text.replace(/^\uFEFF/, ""));
  if (parsed.error) return { kind, expenses: [], errors: [parsed.error] };
  const [header, ...rows] = parsed.rows;
  if (header?.columns.join(",") !== HEADER)
    return { kind, expenses: [], errors: ["header CSV tidak sesuai"] };
  if (rows.length > MAX_RECORDS)
    return {
      kind,
      expenses: [],
      errors: ["File melebihi batas 20.000 transaksi"],
    };
  const expenses: Omit<Expense, "id">[] = [];
  const errors: string[] = [];
  rows.forEach(({ columns, line }) => {
    if (columns.length !== 6) {
      errors.push(`Baris ${line}: jumlah kolom salah`);
      return;
    }
    const [date, type, rawName, rawAmount, category, paymentMethod] = columns;
    const name = /^'[=+\-@']/.test(rawName) ? rawName.slice(1) : rawName;
    const item = {
      date,
      type,
      name,
      amount: /^\d+$/.test(rawAmount) ? Number(rawAmount) : NaN,
      category,
      paymentMethod,
    };
    const error = validate(item, false);
    if (error) errors.push(`Baris ${line}: ${error}`);
    else expenses.push(item as Omit<Expense, "id">);
  });
  if (!rows.length) errors.push("CSV tidak berisi transaksi");
  return { kind, expenses, errors };
}
