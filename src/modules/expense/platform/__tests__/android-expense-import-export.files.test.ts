import { androidExpenseImportExportFiles } from "../android-expense-import-export.files";

const mockPick = jest.fn();
const mockRead = jest.fn();
let mockSize = 100;

jest.mock("expo-document-picker", () => ({
  getDocumentAsync: (...args: unknown[]) => mockPick(...args),
}));
jest.mock("expo-file-system", () => ({
  File: class {
    get size() {
      return mockSize;
    }
    text = mockRead;
  },
}));

describe("Android import file adapter", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSize = 100;
  });

  it("returns the selected file content for the import preview", async () => {
    mockPick.mockResolvedValue({
      canceled: false,
      assets: [{ name: "expenses.csv", size: 100, uri: "content://expenses" }],
    });
    mockRead.mockResolvedValue("date,type\n");
    expect(await androidExpenseImportExportFiles.pickImportFile()).toEqual({
      name: "expenses.csv",
      content: "date,type\n",
    });
    expect(mockPick).toHaveBeenCalledWith({
      type: "*/*",
      copyToCacheDirectory: true,
    });
  });

  it("does not read a file rejected by the size limit", async () => {
    mockPick.mockResolvedValue({
      canceled: false,
      assets: [{ name: "huge.csv", size: 12_000_001, uri: "content://huge" }],
    });
    await expect(
      androidExpenseImportExportFiles.pickImportFile(),
    ).rejects.toThrow("File melebihi 12 MB.");
    expect(mockRead).not.toHaveBeenCalled();
  });

  it("checks the copied file size when the picker omits its size", async () => {
    mockPick.mockResolvedValue({
      canceled: false,
      assets: [{ name: "huge.csv", uri: "content://huge" }],
    });
    mockSize = 12_000_001;
    await expect(
      androidExpenseImportExportFiles.pickImportFile(),
    ).rejects.toThrow("File melebihi 12 MB.");
    expect(mockRead).not.toHaveBeenCalled();
  });

  it("returns null when the user cancels selection", async () => {
    mockPick.mockResolvedValue({ canceled: true });
    expect(await androidExpenseImportExportFiles.pickImportFile()).toBeNull();
    expect(mockRead).not.toHaveBeenCalled();
  });
});
