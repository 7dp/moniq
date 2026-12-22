import { act, renderHook, waitFor } from "@testing-library/react-native";
import { ExpenseRepositoryError } from "../../../errors";
import type { ExpenseWriter } from "../../../repositories";
import { useExpenseChatViewModel } from "../expense-chat.view-model";

describe("expense chat flow", () => {
  it("turns a message into a draft and saves it through the repository", async () => {
    // Arrange
    const create = jest.fn().mockResolvedValue(undefined);
    const repository = {
      create,
      update: jest.fn(),
      remove: jest.fn(),
    } as unknown as ExpenseWriter;
    const { result } = renderHook(() => useExpenseChatViewModel(repository));
    // Act
    act(() => result.current.handleSend("kopi 25 ribu"));
    await waitFor(() => expect(result.current.validation?.isValid).toBe(true));
    await act(async () => result.current.handleSave());
    // Assert
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ name: "kopi", amount: 25000, type: "expense" }),
    );
    expect(result.current.parsedDraft).toBeNull();
    expect(result.current.messages.at(-1)).toMatchObject({
      role: "assistant",
      text: expect.stringContaining("tersimpan"),
    });
  });

  it("keeps a valid draft available for retry when saving fails", async () => {
    // Arrange
    const error = new ExpenseRepositoryError(
      "CREATE_FAILED",
      "database locked",
    );
    const create = jest
      .fn()
      .mockRejectedValueOnce(error)
      .mockResolvedValue(undefined);
    const repository = {
      create,
      update: jest.fn(),
      remove: jest.fn(),
    } as unknown as ExpenseWriter;
    const { result } = renderHook(() => useExpenseChatViewModel(repository));
    act(() => result.current.handleSend("kopi 25 ribu"));
    await waitFor(() => expect(result.current.validation?.isValid).toBe(true));

    // Act
    await act(async () => result.current.handleSave());

    // Assert
    expect(result.current.actionError).toBe(error);
    expect(result.current.parsedDraft).not.toBeNull();
    expect(result.current.isSaveDisabled).toBe(false);
    expect(
      result.current.messages.some((message) =>
        message.text.includes("tersimpan"),
      ),
    ).toBe(false);

    await act(async () => result.current.handleSave());
    expect(create).toHaveBeenCalledTimes(2);
    expect(result.current.parsedDraft).toBeNull();
    expect(result.current.actionError).toBeNull();
  });
});
