export type ImportFile = { name: string; content: string };

export interface ExpenseImportExportFiles {
  pickImportFile(): Promise<ImportFile | null>;
  saveExportFile(
    name: string,
    mimeType: string,
    content: string,
  ): Promise<string | null>;
}
