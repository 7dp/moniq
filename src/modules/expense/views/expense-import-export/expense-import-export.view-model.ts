import { useRef, useState } from "react";
import { Alert } from "react-native";
import dayjs from "dayjs";
import {
  prepareExpenseExport,
  parseImport,
  type ImportPreview,
} from "../../domain";
import { getExpenseErrorMessage, isExpenseRepositoryError } from "../../errors";
import type { ExpenseImportExportFiles } from "../../ports";
import type { ExpenseImportExport } from "../../repositories";

export function useExpenseImportExportViewModel(
  repository: ExpenseImportExport,
  files: ExpenseImportExportFiles,
  onImported: () => void,
) {
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [existingCount, setExistingCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  async function run(action: () => Promise<void>) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await action();
    } catch (error) {
      Alert.alert(
        "Gagal",
        isExpenseRepositoryError(error)
          ? getExpenseErrorMessage(error)
          : error instanceof Error
            ? error.message
            : "Coba lagi.",
      );
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function exportFile(kind: "csv" | "json") {
    await run(async () => {
      const data = await repository.getAll();
      const stamp = dayjs().format("YYYY-MM-DD-HH-mm");
      const name =
        kind === "csv"
          ? `moniq-expenses-${stamp}.csv`
          : `moniq-backup-${stamp}.json`;
      const mimeType = kind === "csv" ? "text/csv" : "application/json";
      const content = prepareExpenseExport(data, kind);
      const savedName = await files.saveExportFile(name, mimeType, content);
      if (savedName)
        Alert.alert(
          "File tersimpan",
          `${savedName} berhasil disimpan ke folder yang dipilih.`,
        );
    });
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
    if (!preview || preview.errors.length || !preview.expenses.length) return;
    const current = preview;
    await run(async () => {
      if (current.kind === "csv") await repository.append(current.expenses);
      else await repository.replaceAll(current.expenses);
      setPreview(null);
      Alert.alert(
        "Selesai",
        `${current.expenses.length} transaksi berhasil diimpor.`,
        [{ text: "OK", onPress: onImported }],
      );
    });
  }

  function confirmImport() {
    if (!preview) return;
    if (preview.kind === "json") {
      Alert.alert(
        "Ganti semua transaksi?",
        `${existingCount} transaksi lama akan diganti oleh ${preview.expenses.length} transaksi dari backup.`,
        [
          { text: "Batal", style: "cancel" },
          {
            text: "Ganti data",
            style: "destructive",
            onPress: () => void commit(),
          },
        ],
      );
    } else void commit();
  }

  return { preview, existingCount, busy, exportFile, pickFile, confirmImport };
}
