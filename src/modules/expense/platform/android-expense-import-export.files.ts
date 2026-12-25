import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import { MAX_FILE_BYTES } from "../domain";
import { saveToAndroidFolder } from "./android-file-storage";
import type { ExpenseImportExportFiles } from "../ports";

export const androidExpenseImportExportFiles: ExpenseImportExportFiles = {
  async pickImportFile() {
    const result = await DocumentPicker.getDocumentAsync({
      type: "*/*",
      copyToCacheDirectory: true,
    });
    if (result.canceled) return null;
    const asset = result.assets[0];
    if (asset.size && asset.size > MAX_FILE_BYTES)
      throw new Error("File melebihi 12 MB.");
    const file = new File(asset.uri);
    if (file.size > MAX_FILE_BYTES) throw new Error("File melebihi 12 MB.");
    return { name: asset.name, content: await file.text() };
  },
  saveExportFile: saveToAndroidFolder,
};
