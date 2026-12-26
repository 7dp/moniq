import {
  MAX_FILE_BYTES,
  MAX_RECORDS,
  exportCsv,
  exportJson,
  parseImport,
  prepareExpenseExport,
} from "../expense-import-export.format";
import type { Expense } from "../../domain";

const sample: Expense = {
  id: 7,
  date: "2026-12-24T10:20:00.000Z",
  type: "expense",
  name: '="Makan,\nsiang"',
  amount: 35000,
  category: "Makan/minum",
  paymentMethod: "Cash",
};

describe("expense import export format", () => {
  it("exports CSV with a protected formula and quoted multiline name", () => {
    const csv = exportCsv([sample]);
    expect(csv).toBe(
      'date,type,name,amount,category,payment_method\r\n2026-12-24T10:20:00.000Z,expense,"\'=""Makan,\nsiang""",35000,Makan/minum,Cash\r\n',
    );
  });

  it("imports a quoted multiline CSV name and removes formula protection", () => {
    const csv =
      'date,type,name,amount,category,payment_method\r\n2026-12-24T10:20:00.000Z,expense,"\'=Makan,\nsiang",35000,Makan/minum,Cash\r\n';
    expect(parseImport(csv, "csv")).toEqual({
      kind: "csv",
      expenses: [
        {
          date: "2026-12-24T10:20:00.000Z",
          type: "expense",
          name: "=Makan,\nsiang",
          amount: 35000,
          category: "Makan/minum",
          paymentMethod: "Cash",
        },
      ],
      errors: [],
    });
  });

  it("normalizes imported timestamps with offsets to UTC", () => {
    const csv =
      "date,type,name,amount,category,payment_method\n2026-12-02T23:30:00+07:00,expense,Kopi,12000,Makan/minum,Cash";
    const imported = {
      type: "expense",
      name: "Kopi",
      amount: 12000,
      category: "Makan/minum",
      paymentMethod: "Cash",
    };
    expect(parseImport(csv, "csv").expenses).toEqual([
      { ...imported, date: "2026-12-02T16:30:00.000Z" },
    ]);

    const backup = exportJson([
      { ...sample, date: "2026-12-02T23:30:00+07:00" },
    ]);
    expect(parseImport(backup, "json").expenses).toEqual([
      { ...sample, date: "2026-12-02T16:30:00.000Z" },
    ]);
  });

  it("treats a date-only CSV value as local midnight", () => {
    const csv =
      "date,type,name,amount,category,payment_method\n2026-12-02,expense,Kopi,12000,Makan/minum,Cash";
    expect(parseImport(csv, "csv").expenses).toEqual([
      {
        type: "expense",
        name: "Kopi",
        amount: 12000,
        category: "Makan/minum",
        paymentMethod: "Cash",
        date: "2026-12-01T17:00:00.000Z",
      },
    ]);
  });

  it("exports JSON with backup metadata and IDs", () => {
    const income: Expense = { ...sample, id: 9, type: "income", name: "Gaji" };
    expect(
      JSON.parse(exportJson([income], "2026-12-24T00:00:00.000Z")),
    ).toEqual({
      format: "moniq-expenses",
      version: 1,
      exportedAt: "2026-12-24T00:00:00.000Z",
      expenses: [income],
    });
  });

  it("imports an independently written JSON backup", () => {
    const content = JSON.stringify({
      format: "moniq-expenses",
      version: 1,
      exportedAt: "2026-12-24T00:00:00.000Z",
      expenses: [{ ...sample, type: "income", name: "Gaji" }],
    });
    expect(parseImport(content, "json")).toEqual({
      kind: "json",
      expenses: [{ ...sample, type: "income", name: "Gaji" }],
      errors: [],
    });
  });

  it("rejects malformed CSV as a whole and reports the failing row", () => {
    const csv =
      "date,type,name,amount,category,payment_method\n2026-12-24,expense,Kopi,12000,Makan/minum,Cash\n2026-02-30,expense,Invalid,3,Makan/minum,Cash";
    const preview = parseImport(csv, "csv");
    expect(preview.errors).toEqual(["Baris 3: tanggal tidak valid"]);
    expect(preview.expenses).toHaveLength(1);
  });

  it("reports the physical line after a multiline quoted CSV field", () => {
    const csv =
      'date,type,name,amount,category,payment_method\n2026-12-24,expense,"Makan\nsiang",35000,Makan/minum,Cash\n2026-12-24,expense,Kopi,bukan-angka,Makan/minum,Cash';
    expect(parseImport(csv, "csv").errors).toEqual([
      "Baris 4: nominal tidak valid",
    ]);
  });

  it("counts CRLF inside quotes as one physical line", () => {
    const csv =
      'date,type,name,amount,category,payment_method\r\n2026-12-24,expense,"A\r\nB\r\nC",35000,Makan/minum,Cash\r\n2026-12-24,expense,Kopi,1000,Makan/minum';
    expect(parseImport(csv, "csv").errors).toEqual([
      "Baris 5: jumlah kolom salah",
    ]);
  });

  it("rejects duplicate IDs and unsupported backup version", () => {
    const backup = JSON.parse(exportJson([sample, { ...sample }])) as {
      version: number;
    };
    expect(parseImport(JSON.stringify(backup), "json").errors).toEqual([
      "Record 2: ID duplikat",
    ]);
    backup.version = 2;
    expect(parseImport(JSON.stringify(backup), "json").errors).toEqual([
      "format atau versi backup tidak didukung",
    ]);
  });

  it("does not accept an empty restore or CSV without rows", () => {
    expect(parseImport(exportJson([]), "json").errors).toContain(
      "backup kosong tidak dapat mengganti data",
    );
    expect(
      parseImport("date,type,name,amount,category,payment_method\n", "csv")
        .errors,
    ).toContain("CSV tidak berisi transaksi");
  });
});

describe("export/import limits", () => {
  it("accepts 50-character names and rejects 51-character names", () => {
    const valid = { ...sample, name: "a".repeat(50) };
    expect(() => prepareExpenseExport([valid], "json")).not.toThrow();
    expect(() =>
      prepareExpenseExport([{ ...valid, name: valid.name + "a" }], "json"),
    ).toThrow("nama tidak valid");
    const invalidBackup = exportJson([{ ...valid, name: valid.name + "a" }]);
    expect(parseImport(invalidBackup, "json").errors).toEqual([
      "Record 1: nama tidak valid",
    ]);
  });

  it("round trips a full backup near the supported size", () => {
    const records: Expense[] = Array.from({ length: MAX_RECORDS }, (_, i) => ({
      ...sample,
      id: i + 1,
      date: "2026-12-24T23:59:59.999Z",
      amount: Number.MAX_SAFE_INTEGER,
      paymentMethod: "ShopeePay",
      name: "\u0001".repeat(50),
    }));
    const content = prepareExpenseExport(records, "json");
    expect(content.length).toBeGreaterThan(10_000_000);
    expect(content.length).toBeLessThanOrEqual(MAX_FILE_BYTES);
    const imported = parseImport(content, "json");
    expect(imported.errors).toEqual([]);
    expect(imported.expenses).toHaveLength(MAX_RECORDS);
    expect(imported.expenses[0]).toEqual(records[0]);
    expect(imported.expenses.at(-1)).toEqual(records.at(-1));
    expect(() =>
      prepareExpenseExport(
        [...records, { ...sample, id: MAX_RECORDS + 1 }],
        "json",
      ),
    ).toThrow("20.000 transaksi");
  });

  it("rejects CSV with more than 20,000 transactions on export and import", () => {
    const records = Array(MAX_RECORDS + 1).fill(sample);
    expect(() => prepareExpenseExport(records, "csv")).toThrow(
      "20.000 transaksi",
    );

    const row = "2026-12-24,expense,Kopi,12000,Makan/minum,Cash";
    const csv =
      "date,type,name,amount,category,payment_method\n" +
      Array(MAX_RECORDS + 1)
        .fill(row)
        .join("\n");
    expect(parseImport(csv, "csv").errors).toEqual([
      "File melebihi batas 20.000 transaksi",
    ]);

    const json = exportJson(records);
    expect(parseImport(json, "json").errors).toEqual([
      "File melebihi batas 20.000 transaksi",
    ]);
  });

  it("uses the same byte boundary for import", () => {
    const backup = exportJson([sample]);
    const padding = " ".repeat(MAX_FILE_BYTES - backup.length);
    expect(parseImport(backup + padding, "json").errors).toEqual([]);
    expect(parseImport(backup + padding + " ", "json").errors).toEqual([
      "file melebihi 12 MB",
    ]);
  });
});
