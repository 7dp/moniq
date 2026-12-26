import { useRef, useState } from "react";
import dayjs from "dayjs";
import {
  prepareExpenseExport,
  parseImport,
  type ImportPreview,
} from "../../domain";
import { getExpenseErrorMessage, isExpenseRepositoryError } from "../../errors";
import type { ExpenseImportExportFiles } from "../../ports";
import type { ExpenseImportExport } from "../../repositories";

function getImportExportErrorMessage(error: unknown) {
  return isExpenseRepositoryError(error)
    ? getExpenseErrorMessage(error)
    : error instanceof Error
      ? error.message
      : "Coba lagi.";
}

export function useExpenseImportExportViewModel(
  repository: ExpenseImportExport,
  files: ExpenseImportExportFiles,
) {
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [existingCount, setExistingCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const busyRef = useRef(false);

  async function run(action: () => Promise<void>) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setErrorMessage(null);
    try {
      await action();
    } catch (error) {
      setErrorMessage(getImportExportErrorMessage(error));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function exportFile(kind: "csv" | "json") {
    let savedName: string | null = null;
    await run(async () => {
      const data = await repository.getAll();
      const stamp = dayjs().format("YYYY-MM-DD-HH-mm");
      const name =
        kind === "csv"
          ? `moniq-expenses-${stamp}.csv`
          : `moniq-backup-${stamp}.json`;
      const mimeType = kind === "csv" ? "text/csv" : "application/json";
      const content = prepareExpenseExport(data, kind);
      savedName = await files.saveExportFile(name, mimeType, content);
    });
    return savedName;
  }

  async function pickFile() {
    await run(async () => {
      setPreview(null);
      const file = await files.pickImportFile();
      if (!file) return;
      const kind = file.name.toLowerCase().endsWith(".csv")
        ? "csv"
        : file.name.toLowerCase().endsWith(".json")
          ? "json"
          : null;
      if (!kind) throw new Error("Pilih file .csv atau .json.");
      setPreview(parseImport(file.content, kind));
      if (kind === "json") setExistingCount(await repository.count());
    });
  }

  async function commit() {
    if (!preview || preview.errors.length || !preview.expenses.length) {
      return null;
    }
    const current = preview;
    let importedCount: number | null = null;
    await run(async () => {
      if (current.kind === "csv") await repository.append(current.expenses);
      else await repository.replaceAll(current.expenses);
      setPreview(null);
      importedCount = current.expenses.length;
    });
    return importedCount;
  }

  return {
    preview,
    existingCount,
    busy,
    errorMessage,
    exportFile,
    pickFile,
    commit,
  };
}
