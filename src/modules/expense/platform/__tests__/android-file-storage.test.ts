import { saveToAndroidFolder } from "../android-file-storage";

const mockPick = jest.fn();
const mockWrite = jest.fn();
const mockDelete = jest.fn();
const mockCreateFile = jest.fn(() => ({
  name: "moniq-expenses-2026-12-24.csv",
  write: mockWrite,
  delete: mockDelete,
}));

describe("saving export to Android storage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPick.mockResolvedValue({ createFile: mockCreateFile });
  });

  it("writes the CSV to a file in the chosen folder", async () => {
    const saved = await saveToAndroidFolder(
      "moniq-expenses-2026-12-24.csv",
      "text/csv",
      "date,type\r\n",
      mockPick,
    );
    expect(mockCreateFile).toHaveBeenCalledWith(
      "moniq-expenses-2026-12-24.csv",
      "text/csv",
    );
    expect(mockWrite).toHaveBeenCalledWith("date,type\r\n");
    expect(saved).toBe("moniq-expenses-2026-12-24.csv");
  });

  it("returns without creating a file when folder selection is cancelled", async () => {
    mockPick.mockRejectedValue(
      new Error("The file picker was cancelled by the user"),
    );
    expect(
      await saveToAndroidFolder("x.csv", "text/csv", "data", mockPick),
    ).toBeNull();
    expect(mockCreateFile).not.toHaveBeenCalled();
  });

  it("removes an incomplete file after a write failure", async () => {
    mockWrite.mockImplementationOnce(() => {
      throw new Error("disk full");
    });
    await expect(
      saveToAndroidFolder("x.csv", "text/csv", "data", mockPick),
    ).rejects.toThrow("disk full");
    expect(mockDelete).toHaveBeenCalledTimes(1);
  });
});
