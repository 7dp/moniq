import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ElementRef,
} from "react";
import { Alert, LayoutChangeEvent } from "react-native";
import { KeyboardChatScrollView } from "react-native-keyboard-controller";
import { useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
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

export function useExpenseChatViewModel(repository: ExpenseWriter) {
  const scrollViewRef = useRef<ElementRef<typeof KeyboardChatScrollView>>(null);

  const insets = useSafeAreaInsets();
  const [inputFocusTo, setInputFocusTo] = useState<
    "name" | "amount" | "chat" | null
  >(null);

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

  const extraContentPadding = useSharedValue(0);

  const onInputLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const height = e.nativeEvent.layout.height;

      extraContentPadding.value = withTiming(Math.max(height - 50, 0), {
        duration: 250,
      });
    },
    [extraContentPadding],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 50);

    return () => clearTimeout(timer);
  }, [messages, parsedDraft, watchedAmount, watchedDate, watchedName]);

  async function handleSave() {
    if (!parsedDraft || !validation) return;

    if (!validation.isValid) {
      Alert.alert("draft belum siap", validation.parseNotes.join("\n"));
      return;
    }

    if (expenseActions.isSaving) return;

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
    } catch (error) {
      if (error instanceof InvalidExpenseAmountError) {
        Alert.alert("nominal tidak valid", error.message);
      }
      // Repository errors are shown by useExpenseErrorToast.
    }
  }

  return {
    COMPOSER_PLACEHOLDER,
    composerValue,
    EXAMPLE_PROMPTS,
    extraContentPadding,
    form,
    getFriendlyDateLabel,
    handleSave,
    handleSend,
    handleToggleAmountUnit,
    inputFocusTo,
    insets,
    isDatePickerOpen,
    isKUom,
    isSaveDisabled,
    isSaving: expenseActions.isSaving,
    messages,
    onInputLayout,
    parsedDraft,
    pickerDate,
    previewNotes,
    scrollViewRef,
    setComposerValue,
    setInputFocusTo,
    setIsDatePickerOpen,
    validation,
    actionError: expenseActions.actionError,
  };
}
