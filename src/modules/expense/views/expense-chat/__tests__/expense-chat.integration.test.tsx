import React from "react";
import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { ExpenseChatView } from "../expense-chat.view";

const mockCreate = jest.fn();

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

describe("ExpenseChatView integration", () => {
  beforeEach(() => {
    mockCreate.mockReset();
    mockCreate.mockResolvedValue(undefined);
  });

  it("parses a chat message, lets the user edit the draft, and saves the normalized expense", async () => {
    const {
      getByDisplayValue,
      getByPlaceholderText,
      getByTestId,
      getByText,
      queryByPlaceholderText,
    } = render(<ExpenseChatView />);

    fireEvent.changeText(
      getByTestId("expense-chat-composer-input"),
      "makan siang 45 ribu"
    );
    fireEvent.press(getByTestId("expense-chat-send-button"));

    await waitFor(() => {
      expect(getByDisplayValue("makan siang")).toBeTruthy();
      expect(getByDisplayValue("45")).toBeTruthy();
    });

    fireEvent.changeText(getByPlaceholderText("Beli apa?"), "makan siang tim");
    fireEvent.press(getByText("K"));

    await waitFor(() => {
      expect(getByDisplayValue("45000")).toBeTruthy();
      expect(getByText("Rp")).toBeTruthy();
    });

    fireEvent.press(getByTestId("expense-chat-save-button"));

    await waitFor(() => {
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: 45000,
          category: "Lainnya",
          name: "makan siang tim",
          paymentMethod: "Cash",
          type: "expense",
        })
      );
      expect(getByText(/^Tersimpan: makan siang tim/)).toBeTruthy();
      expect(queryByPlaceholderText("Beli apa?")).toBeNull();
    });
  });
});
