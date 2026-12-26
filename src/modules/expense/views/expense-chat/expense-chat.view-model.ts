import { InvalidExpenseAmountError, toNewExpense } from "../../domain";
import { useExpenseActions } from "../../hooks";
import type { ExpenseWriter } from "../../repositories";
import { getFormattedAmount, getFriendlyDateLabel } from "../../utils";
import { useExpenseChatConversation } from "./useExpenseChatConversation";
import { useExpenseChatDraft } from "./useExpenseChatDraft";

const EXAMPLE_PROMPTS = [
  "kopi susu 25rb tadi pagi",
  "makan siang 45 ribu kemarin",
  "grab 18k tadi malam",
];

const COMPOSER_PLACEHOLDER = "contoh: kopi 25rb tadi pagi";

export type ExpenseChatSaveResult =
  | { status: "saved" }
  | { status: "invalid"; title: string; message: string }
  | { status: "failed" }
  | null;

export function useExpenseChatViewModel(repository: ExpenseWriter) {
  const expenseActions = useExpenseActions(repository);

  const {
    form,
    parsedDraft,
    isDatePickerOpen,
    setIsDatePickerOpen,
    isKUom,
    applyDraft,
    clearDraft,
    handleToggleAmountUnit,
    watchedName,
    watchedAmount,
    watchedDate,
    validation,
    previewNotes,
    pickerDate,
  } = useExpenseChatDraft();

  const {
    messages,
    composerValue,
    setComposerValue,
    handleSend,
    addAssistantMessage,
  } = useExpenseChatConversation({ applyDraft });

  const isSaveDisabled = !validation?.isValid || expenseActions.isSaving;

  async function handleSave(): Promise<ExpenseChatSaveResult> {
    if (!parsedDraft || !validation) return null;

    if (!validation.isValid) {
      return {
        status: "invalid",
        title: "draft belum siap",
        message: validation.parseNotes.join("\n"),
      };
    }

    if (expenseActions.isSaving) return null;

    try {
      const values = {
        name: validation.normalizedDraft.name,
        amount: form.getValues("amount"),
        date: validation.normalizedDraft.date,
      };

      await expenseActions.create(toNewExpense(values, isKUom));

      addAssistantMessage(
        `tersimpan: ${validation.normalizedDraft.name} ${getFormattedAmount(
          Number(validation.normalizedDraft.amount),
        )}.`,
        "assistant-saved",
      );

      clearDraft();
      return { status: "saved" };
    } catch (error) {
      if (error instanceof InvalidExpenseAmountError) {
        return {
          status: "invalid",
          title: "nominal tidak valid",
          message: error.message,
        };
      }
      // Repository errors are shown by useExpenseErrorToast.
      return { status: "failed" };
    }
  }

  return {
    COMPOSER_PLACEHOLDER,
    composerValue,
    EXAMPLE_PROMPTS,
    form,
    getFriendlyDateLabel,
    handleSave,
    handleSend,
    handleToggleAmountUnit,
    isDatePickerOpen,
    isKUom,
    isSaveDisabled,
    isSaving: expenseActions.isSaving,
    messages,
    parsedDraft,
    pickerDate,
    previewNotes,
    setComposerValue,
    setIsDatePickerOpen,
    validation,
    watchedAmount,
    watchedDate,
    watchedName,
    actionError: expenseActions.actionError,
  };
}
