import dayjs from "dayjs";
import { useCallback, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Alert, LayoutChangeEvent, ToastAndroid } from "react-native";
import { useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getExpenseErrorMessage } from "../../errors";
import { useExpenses } from "../../hooks";
import { expenseRepository } from "../../repositories";
import { getFormattedAmount, getFriendlyDay } from "../../utils";
import {
  DEFAULT_DATE_NOTE,
  parseExpenseMessage,
  validateDraft,
} from "./parser";
import { ExpenseChatDraft, ExpenseChatValidation } from "./types";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
};

type ExpenseChatFormValues = {
  name: string;
  amount: string;
  date: string;
};

export type ChatScrollRef = {
  scrollToEnd: (options?: { animated?: boolean }) => void;
};

export function useExpenseChatViewModel() {
  const EXAMPLE_PROMPTS = [
    "kopi susu 25rb tadi pagi",
    "makan siang 45 ribu kemarin",
    "grab 18k tadi malam",
  ];

  const THOUSAND = 1000;
  const COMPOSER_PLACEHOLDER = "contoh: kopi 25rb tadi pagi";

  const scrollViewRef = useRef<ChatScrollRef | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [composerValue, setComposerValue] = useState("");
  const [parsedDraft, setParsedDraft] = useState<ExpenseChatDraft | null>(null);
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [isKUom, setIsKUom] = useState(true);
  const expenses = useExpenses(expenseRepository);
  const insets = useSafeAreaInsets();
  const [inputFocusTo, setInputFocusTo] = useState<
    "name" | "amount" | "chat" | null
  >(null);

  const form = useForm<ExpenseChatFormValues>({
    defaultValues: {
      name: "",
      amount: "",
      date: getDefaultDateString(),
    },
    mode: "onTouched",
  });

  const { getValues, reset, setValue, watch } = form;
  const watchedName = watch("name");
  const watchedAmount = watch("amount");
  const watchedDate = watch("date");
  const normalizedAmount = normalizeFormAmount(watchedAmount, isKUom);

  const validation: ExpenseChatValidation | null = parsedDraft
    ? validateDraft({
        ...parsedDraft,
        name: watchedName,
        amount: normalizedAmount?.toString() ?? watchedAmount,
        date: watchedDate,
      })
    : null;
  const isSaveDisabled = !validation?.isValid || expenses.isSaving;
  const previewNotes = validation
    ? [
        ...(parsedDraft?.parseNotes.includes(DEFAULT_DATE_NOTE) &&
        watchedDate === parsedDraft.date
          ? [DEFAULT_DATE_NOTE]
          : []),
        ...validation.parseNotes,
      ]
    : [];
  const pickerDate = dayjs(watchedDate).isValid()
    ? dayjs(watchedDate).toDate()
    : new Date();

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

  function buildAssistantMessage(draft: ExpenseChatDraft) {
    if (draft.missingFields.length > 0) {
      return "Aku sudah isi sebagian draft-nya. Lengkapi dulu sebelum disimpan ya.";
    }

    if (draft.parseNotes.length > 0) {
      return "Draft expense sudah siap. Cek sekali lagi sebelum simpan ya.";
    }

    return "Siap, draft expense-nya sudah kebaca. Tinggal cek lalu simpan.";
  }

  function getDefaultDateString() {
    return dayjs().toISOString();
  }

  function getFriendlyDateLabel(dateStr: string) {
    const date = dayjs(dateStr);
    return `${getFriendlyDay(date).split(",").at(0)?.trim()}, ${date.format(
      "HH:mm",
    )}`;
  }

  function formatThousandsInput(value: number) {
    const amountInThousands = value / THOUSAND;

    if (Number.isInteger(amountInThousands)) {
      return amountInThousands.toString();
    }

    return amountInThousands.toString().replace(/(\.\d*?)0+$/, "$1");
  }

  function normalizeRpInput(rawValue: string) {
    const digitsOnly = rawValue.trim().replace(/[.,]/g, "");
    if (!digitsOnly) return null;

    const parsed = parseInt(digitsOnly, 10);
    return Number.isNaN(parsed) ? null : parsed;
  }

  function normalizeKInput(rawValue: string) {
    const normalized = rawValue.trim().replace(",", ".");
    if (!normalized) return null;

    const parsed = parseFloat(normalized);
    return Number.isNaN(parsed) ? null : Math.round(parsed * THOUSAND);
  }

  function normalizeFormAmount(rawValue: string, isKUom: boolean) {
    return isKUom ? normalizeKInput(rawValue) : normalizeRpInput(rawValue);
  }

  function formatAmountForInput(amount: number, isKUom: boolean) {
    return isKUom ? formatThousandsInput(amount) : amount.toString();
  }

  function buildFormValuesFromDraft(
    draft: ExpenseChatDraft,
    isKUom: boolean,
  ): ExpenseChatFormValues {
    return {
      name: draft.name,
      amount: draft.amount
        ? formatAmountForInput(Number(draft.amount), isKUom)
        : "",
      date: draft.date,
    };
  }

  function clearDraft() {
    setParsedDraft(null);
    setIsDatePickerOpen(false);
    setIsKUom(true);
    reset({ name: "", amount: "", date: getDefaultDateString() });
  }

  function handleSend(message = composerValue) {
    const value = message.trim();
    if (!value) return;

    const nextDraft = parseExpenseMessage(value);
    const createdAt = Date.now();

    setMessages((prev) => [
      ...prev,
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
    setParsedDraft(nextDraft);
    reset(buildFormValuesFromDraft(nextDraft, isKUom));
    setComposerValue("");
  }

  function handleToggleAmountUnit() {
    const nextIsKUom = !isKUom;
    const currentAmount = getValues("amount");
    const currentAmountValue = normalizeFormAmount(currentAmount, isKUom);

    setIsKUom(nextIsKUom);

    if (currentAmountValue !== null) {
      setValue("amount", formatAmountForInput(currentAmountValue, nextIsKUom));
    }
  }

  async function handleSave() {
    if (!parsedDraft || !validation) return;

    if (!validation.isValid) {
      Alert.alert("Draft belum siap", validation.parseNotes.join("\n"));
      return;
    }

    if (expenses.isSaving) return;

    try {
      await expenses.create({
        name: validation.normalizedDraft.name,
        amount: Number(validation.normalizedDraft.amount),
        date: validation.normalizedDraft.date,
        type: "expense",
        category: "Lainnya",
        paymentMethod: "Cash",
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-assistant-saved`,
          role: "assistant",
          text: `Tersimpan: ${validation.normalizedDraft.name} ${getFormattedAmount(
            Number(validation.normalizedDraft.amount),
          )}.`,
        },
      ]);
      clearDraft();
    } catch (error) {
      ToastAndroid.show(getExpenseErrorMessage(error), ToastAndroid.LONG);
    }
  }

  return {
    buildAssistantMessage,
    buildFormValuesFromDraft,
    COMPOSER_PLACEHOLDER,
    composerValue,
    EXAMPLE_PROMPTS,
    extraContentPadding,
    form,
    getDefaultDateString,
    getFriendlyDateLabel,
    handleSave,
    handleSend,
    handleToggleAmountUnit,
    inputFocusTo,
    insets,
    isDatePickerOpen,
    isKUom,
    isSaveDisabled,
    isSaving: expenses.isSaving,
    messages,
    normalizeFormAmount,
    onInputLayout,
    parsedDraft,
    pickerDate,
    previewNotes,
    scrollViewRef,
    setComposerValue,
    setInputFocusTo,
    setIsDatePickerOpen,
    validation,
  };
}
