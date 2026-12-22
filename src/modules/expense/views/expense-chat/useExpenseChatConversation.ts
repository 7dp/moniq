import { useState } from "react";
import { parseExpenseMessage, type ExpenseChatDraft } from "../../domain";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
};

type Params = {
  applyDraft: (draft: ExpenseChatDraft) => void;
};

export function useExpenseChatConversation({ applyDraft }: Params) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [composerValue, setComposerValue] = useState("");

  function buildAssistantMessage(draft: ExpenseChatDraft) {
    if (draft.missingFields.length > 0) {
      return "aku sudah isi sebagian draft-nya. lengkapi dulu sebelum disimpan ya.";
    }

    if (draft.parseNotes.length > 0) {
      return "draft expense sudah siap. cek sekali lagi sebelum simpan ya.";
    }

    return "siap, draft expense-nya sudah kebaca. tinggal cek lalu simpan.";
  }

  function handleSend(message = composerValue) {
    const value = message.trim();
    if (!value) return;

    const nextDraft = parseExpenseMessage(value);
    const createdAt = Date.now();

    setMessages((previous) => [
      ...previous,
      {
        id: `${createdAt}-user`,
        role: "user",
        text: value,
      },
      {
        id: `${createdAt}-assistant`,
        role: "assistant",
        text: buildAssistantMessage(nextDraft),
      },
    ]);

    applyDraft(nextDraft);
    setComposerValue("");
  }

  function addAssistantMessage(text: string, idSuffix = "assistant") {
    setMessages((previous) => [
      ...previous,
      {
        id: `${Date.now()}-${idSuffix}`,
        role: "assistant",
        text,
      },
    ]);
  }

  return {
    messages,
    composerValue,
    setComposerValue,
    handleSend,
    addAssistantMessage,
  };
}
