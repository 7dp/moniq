import React from "react";
import { Alert } from "react-native";
import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { ExpenseChatView } from "../expense-chat.view";

const mockCreate = jest.fn();

jest.mock("@expo/vector-icons", () => ({
  Feather: "Feather",
  Ionicons: "Ionicons",
}));
jest.mock("react-native-date-picker", () => "DatePicker");
jest.mock("react-native-keyboard-controller", () => ({
  KeyboardChatScrollView: "ScrollView",
  KeyboardStickyView: "View",
}));
jest.mock("react-native-safe-area-context", () => {
  return {
    SafeAreaView: "View",
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});
jest.mock("@/app/navigator", () => ({
  useNavigation: () => ({
    navigate: jest.fn(),
    setOptions: jest.fn(),
  }),
}));

jest.mock("@/modules/expense/hooks", () => ({
  useExpenses: () => ({
    create: mockCreate,
  }),
}));

describe("ExpenseChatView", () => {
  beforeEach(() => {
    mockCreate.mockReset();
    jest.spyOn(Alert, "alert").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("shows a parsed preview after sending a message", async () => {
    const { getByPlaceholderText, getByTestId, getByText } = render(
      <ExpenseChatView />
    );

    fireEvent.changeText(
      getByTestId("expense-chat-composer-input"),
      "kopi 25rb"
    );
    fireEvent.press(getByTestId("expense-chat-send-button"));

    await waitFor(() => {
      expect(getByPlaceholderText("Beli apa?")).toBeTruthy();
      expect(
        getByText("Draft expense sudah siap. Cek sekali lagi sebelum simpan ya.")
      ).toBeTruthy();
    });
  });

  it("updates draft fields and saves through the existing create flow", async () => {
    const { getByPlaceholderText, getByTestId } = render(
      <ExpenseChatView />
    );

    fireEvent.changeText(
      getByTestId("expense-chat-composer-input"),
      "kopi"
    );
    fireEvent.press(getByTestId("expense-chat-send-button"));

    fireEvent.changeText(getByPlaceholderText("Bayar berapa?"), "25");
    fireEvent.press(getByTestId("expense-chat-save-button"));

    await waitFor(() => {
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "kopi",
          amount: 25000,
          type: "expense",
          category: "Lainnya",
          paymentMethod: "Cash",
        })
      );
    });
  });

  it("keeps the save action disabled for invalid drafts", async () => {
    const { getByTestId } = render(
      <ExpenseChatView />
    );

    fireEvent.changeText(getByTestId("expense-chat-composer-input"), "25rb");
    fireEvent.press(getByTestId("expense-chat-send-button"));

    await waitFor(() => {
      expect(
        getByTestId("expense-chat-save-button").props.accessibilityState.disabled
      ).toBe(true);
    });
  });
});
