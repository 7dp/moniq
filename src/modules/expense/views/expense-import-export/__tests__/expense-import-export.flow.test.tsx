import { act, fireEvent, render, waitFor } from "@testing-library/react-native";
import { Alert } from "react-native";
import { ExpenseRepositoryError } from "../../../errors";
import { ExpenseImportExportView } from "../expense-import-export.view";

const mockRepository = {
  getAll: jest.fn(),
  count: jest.fn(),
  append: jest.fn(),
  replaceAll: jest.fn(),
};
const mockGoBack = jest.fn();
const mockSetOptions = jest.fn();
const mockNavigation = { goBack: mockGoBack, setOptions: mockSetOptions };
const mockFiles = {
  pickImportFile: jest.fn(),
  saveExportFile: jest.fn(),
};

jest.mock("@/app/dependencies-provider", () => ({
  useAppDependencies: () => ({
    expense: { repository: mockRepository, importExportFiles: mockFiles },
  }),
}));
jest.mock("@/app/navigator", () => ({
  useNavigation: () => mockNavigation,
}));

const csv =
  "date,type,name,amount,category,payment_method\n2026-12-24T10:20:00.000Z,expense,Kopi,12000,Makan/minum,Cash";
const json = JSON.stringify({
  format: "moniq-expenses",
  version: 1,
  exportedAt: "2026-12-24T00:00:00.000Z",
  expenses: [
    {
      id: 12,
      date: "2026-12-24T10:20:00.000Z",
      type: "expense",
      name: "Kopi",
      amount: 12000,
      category: "Makan/minum",
      paymentMethod: "Cash",
    },
  ],
});

describe("expense import export flow", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, "alert").mockImplementation(jest.fn());
    mockRepository.count.mockResolvedValue(3);
    mockRepository.append.mockResolvedValue(undefined);
    mockRepository.replaceAll.mockResolvedValue(undefined);
    mockFiles.saveExportFile.mockResolvedValue("export.csv");
  });

  it("exports the complete repository data through the file port", async () => {
    mockRepository.getAll.mockResolvedValue(JSON.parse(json).expenses);
    const screen = render(<ExpenseImportExportView />);
    fireEvent.press(screen.getByText("Export CSV"));
    await waitFor(() =>
      expect(mockFiles.saveExportFile).toHaveBeenCalledWith(
        expect.stringMatching(
          /^moniq-expenses-\d{4}-\d{2}-\d{2}-\d{2}-\d{2}\.csv$/,
        ),
        "text/csv",
        expect.stringContaining(
          "2026-12-24T10:20:00.000Z,expense,Kopi,12000,Makan/minum,Cash",
        ),
      ),
    );
    expect(Alert.alert).toHaveBeenCalledWith(
      "File tersimpan",
      expect.stringContaining("export.csv"),
    );
  });

  it("includes local hour and minute in the JSON backup filename", async () => {
    mockRepository.getAll.mockResolvedValue(JSON.parse(json).expenses);
    const screen = render(<ExpenseImportExportView />);
    fireEvent.press(screen.getByText("Buat backup JSON"));
    await waitFor(() =>
      expect(mockFiles.saveExportFile).toHaveBeenCalledWith(
        expect.stringMatching(
          /^moniq-backup-\d{4}-\d{2}-\d{2}-\d{2}-\d{2}\.json$/,
        ),
        "application/json",
        expect.stringContaining('"format": "moniq-expenses"'),
      ),
    );
  });

  it("does not open storage or report success for an invalid backup", async () => {
    mockRepository.getAll.mockResolvedValue([
      { ...JSON.parse(json).expenses[0], name: "a".repeat(51) },
    ]);
    const screen = render(<ExpenseImportExportView />);
    fireEvent.press(screen.getByText("Buat backup JSON"));

    await waitFor(() =>
      expect(Alert.alert).toHaveBeenCalledWith(
        "Gagal",
        expect.stringContaining("nama tidak valid"),
      ),
    );
    expect(mockFiles.saveExportFile).not.toHaveBeenCalled();
  });

  it("shows progress and blocks another export until the file is saved", async () => {
    mockRepository.getAll.mockResolvedValue(JSON.parse(json).expenses);
    let finishExport!: (name: string) => void;
    mockFiles.saveExportFile.mockImplementation(
      () => new Promise<string>((resolve) => (finishExport = resolve)),
    );
    const screen = render(<ExpenseImportExportView />);

    fireEvent.press(screen.getByText("Export CSV"));
    await waitFor(() =>
      expect(mockFiles.saveExportFile).toHaveBeenCalledTimes(1),
    );
    expect(screen.getByText("Memproses...")).toBeTruthy();

    fireEvent.press(screen.getByText("Buat backup JSON"));
    expect(mockRepository.getAll).toHaveBeenCalledTimes(1);

    await act(async () => finishExport("export.csv"));
    expect(screen.queryByText("Memproses...")).toBeNull();
  });

  it("keeps the preview available and shows a friendly error when import fails", async () => {
    mockFiles.pickImportFile.mockResolvedValue({
      name: "expense.csv",
      content: csv,
    });
    mockRepository.append.mockRejectedValueOnce(
      new ExpenseRepositoryError("IMPORT_FAILED", "database locked"),
    );
    const screen = render(<ExpenseImportExportView />);
    fireEvent.press(screen.getByText("Import file"));
    await waitFor(() =>
      expect(screen.getByText("Tambahkan transaksi")).toBeTruthy(),
    );
    fireEvent.press(screen.getByText("Tambahkan transaksi"));
    await waitFor(() =>
      expect(Alert.alert).toHaveBeenCalledWith(
        "Gagal",
        "import expense gagal.",
      ),
    );
    expect(screen.getByText("Tambahkan transaksi")).toBeTruthy();
  });

  it("previews CSV and appends only after user presses the import action", async () => {
    mockFiles.pickImportFile.mockResolvedValue({
      name: "expense.csv",
      content: csv,
    });
    const screen = render(<ExpenseImportExportView />);
    fireEvent.press(screen.getByText("Import file"));
    await waitFor(() =>
      expect(screen.getByText("1 transaksi valid · 0 masalah")).toBeTruthy(),
    );
    expect(mockRepository.append).not.toHaveBeenCalled();
    expect(mockRepository.count).not.toHaveBeenCalled();
    fireEvent.press(screen.getByText("Tambahkan transaksi"));
    await waitFor(() =>
      expect(mockRepository.append).toHaveBeenCalledWith([
        {
          date: "2026-12-24T10:20:00.000Z",
          type: "expense",
          name: "Kopi",
          amount: 12000,
          category: "Makan/minum",
          paymentMethod: "Cash",
        },
      ]),
    );
    expect(mockRepository.replaceAll).not.toHaveBeenCalled();
  });

  it("requires explicit confirmation before replacing data from JSON", async () => {
    mockFiles.pickImportFile.mockResolvedValue({
      name: "backup.json",
      content: json,
    });
    const screen = render(<ExpenseImportExportView />);
    fireEvent.press(screen.getByText("Import file"));
    await waitFor(() =>
      expect(
        screen.getByText(
          "3 transaksi lama akan diganti oleh data dari backup.",
        ),
      ).toBeTruthy(),
    );
    expect(mockRepository.count).toHaveBeenCalledTimes(1);
    fireEvent.press(screen.getByText("Pulihkan backup"));
    expect(mockRepository.replaceAll).not.toHaveBeenCalled();
    expect(Alert.alert).toHaveBeenCalledWith(
      "Ganti semua transaksi?",
      "3 transaksi lama akan diganti oleh 1 transaksi dari backup.",
      expect.any(Array),
    );
    const confirm = (Alert.alert as jest.Mock).mock.calls.at(-1)[2][1].onPress;
    await act(async () => {
      confirm();
    });
    await waitFor(() =>
      expect(mockRepository.replaceAll).toHaveBeenCalledWith(
        JSON.parse(json).expenses,
      ),
    );
  });

  it("blocks malformed import and never mutates data", async () => {
    mockFiles.pickImportFile.mockResolvedValue({
      name: "expense.csv",
      content: csv.replace("12000", "oops"),
    });
    const screen = render(<ExpenseImportExportView />);
    fireEvent.press(screen.getByText("Import file"));
    await waitFor(() =>
      expect(screen.getByText("Baris 2: nominal tidak valid")).toBeTruthy(),
    );
    expect(screen.queryByText("Tambahkan transaksi")).toBeNull();
    expect(mockRepository.append).not.toHaveBeenCalled();
    expect(mockRepository.replaceAll).not.toHaveBeenCalled();
  });
});
