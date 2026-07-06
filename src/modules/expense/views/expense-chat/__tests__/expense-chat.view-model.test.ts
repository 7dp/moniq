import { Alert } from "react-native";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { useExpenseChatViewModel } from "../expense-chat.view-model";

const mockUseExpenses = jest.fn();

jest.mock("../../../hooks", () => ({
  useExpenses: () => mockUseExpenses(),
}));

describe("useExpenseChatViewModel", () => {
  const createExpense = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseExpenses.mockReturnValue({
      create: createExpense,
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("parses a sent message into chat messages and form values", async () => {
    const { result } = renderHook(() => useExpenseChatViewModel());

    act(() => {
      result.current.handleSend("kopi susu 25rb tadi pagi");
    });

    await waitFor(() => {
      expect(result.current.messages).toHaveLength(2);
      expect(result.current.parsedDraft?.name).toBe("kopi susu");
      expect(result.current.form.getValues("name")).toBe("kopi susu");
      expect(result.current.form.getValues("amount")).toBe("25");
      expect(result.current.composerValue).toBe("");
      expect(result.current.validation?.isValid).toBe(true);
    });
  });

  it("ignores blank messages", () => {
    const { result } = renderHook(() => useExpenseChatViewModel());

    act(() => {
      result.current.handleSend("   ");
    });

    expect(result.current.messages).toEqual([]);
    expect(result.current.parsedDraft).toBeNull();
  });

  it("converts the amount input when toggling between K and Rp units", async () => {
    const { result } = renderHook(() => useExpenseChatViewModel());

    act(() => {
      result.current.handleSend("grab 12.5rb");
    });

    await waitFor(() => {
      expect(result.current.form.getValues("amount")).toBe("12.5");
    });

    act(() => {
      result.current.handleToggleAmountUnit();
    });

    await waitFor(() => {
      expect(result.current.isKUom).toBe(false);
      expect(result.current.form.getValues("amount")).toBe("12500");
    });

    act(() => {
      result.current.handleToggleAmountUnit();
    });

    await waitFor(() => {
      expect(result.current.isKUom).toBe(true);
      expect(result.current.form.getValues("amount")).toBe("12.5");
    });
  });

  it("saves a valid draft through the expenses create flow and clears the draft", async () => {
    createExpense.mockResolvedValue(undefined);
    const { result } = renderHook(() => useExpenseChatViewModel());

    act(() => {
      result.current.handleSend("kopi 25rb");
    });

    await waitFor(() => {
      expect(result.current.validation?.isValid).toBe(true);
    });

    await act(async () => {
      await result.current.handleSave();
    });

    expect(createExpense).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 25000,
        category: "Lainnya",
        name: "kopi",
        paymentMethod: "Cash",
        type: "expense",
      })
    );
    expect(result.current.parsedDraft).toBeNull();
    expect(result.current.messages.at(-1)?.text).toContain("Tersimpan: kopi");
  });

  it("shows an alert instead of saving an invalid draft", async () => {
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const { result } = renderHook(() => useExpenseChatViewModel());

    act(() => {
      result.current.handleSend("kopi");
    });

    await waitFor(() => {
      expect(result.current.validation?.isValid).toBe(false);
    });

    await act(async () => {
      await result.current.handleSave();
    });

    expect(createExpense).not.toHaveBeenCalled();
    expect(alertSpy).toHaveBeenCalledWith(
      "Draft belum siap",
      expect.stringContaining("Nominal harus berupa angka yang valid.")
    );
  });

  it("normalizes form amounts for both supported units", () => {
    const { result } = renderHook(() => useExpenseChatViewModel());

    expect(result.current.normalizeFormAmount("12,5", true)).toBe(12500);
    expect(result.current.normalizeFormAmount("12.500", false)).toBe(12500);
    expect(result.current.normalizeFormAmount("", true)).toBeNull();
  });

  it("updates extra content padding from the input layout", () => {
    const { result } = renderHook(() => useExpenseChatViewModel());

    act(() => {
      result.current.onInputLayout({
        nativeEvent: { layout: { height: 84 } },
      } as any);
    });

    expect(result.current.extraContentPadding.value).toBe(34);
  });
});
