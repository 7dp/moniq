import dayjs from "dayjs";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  DEFAULT_DATE_NOTE,
  formatExpenseFormAmount,
  parseExpenseFormAmount,
  type ExpenseChatDraft,
  type ExpenseChatValidation,
  validateDraft,
} from "../../domain";

export type ExpenseChatFormValues = {
  name: string;
  amount: string;
  date: string;
};

export function useExpenseChatDraft() {
  const [parsedDraft, setParsedDraft] = useState<ExpenseChatDraft | null>(null);

  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

  const [isKUom, setIsKUom] = useState(true);

  const form = useForm<ExpenseChatFormValues>({
    defaultValues: {
      name: "",
      amount: "",
      date: dayjs().toISOString(),
    },
    mode: "onTouched",
  });

  function buildFormValuesFromDraft(
    draft: ExpenseChatDraft,
    isKUom: boolean
  ): ExpenseChatFormValues {
    return {
      name: draft.name,
      amount: draft.amount
        ? formatExpenseFormAmount(Number(draft.amount), isKUom)
        : "",
      date: draft.date,
    };
  }

  function clearDraft() {
    setParsedDraft(null);
    setIsDatePickerOpen(false);
    setIsKUom(true);

    form.reset({
      name: "",
      amount: "",
      date: dayjs().toISOString(),
    });
  }

  function applyDraft(draft: ExpenseChatDraft) {
    setParsedDraft(draft);
    form.reset(buildFormValuesFromDraft(draft, isKUom));
  }

  function handleToggleAmountUnit() {
    const nextIsKUom = !isKUom;
    const currentAmount = form.getValues("amount");
    const currentAmountValue = parseExpenseFormAmount(currentAmount, isKUom);

    setIsKUom(nextIsKUom);

    if (currentAmountValue !== null) {
      form.setValue(
        "amount",
        formatExpenseFormAmount(currentAmountValue, nextIsKUom)
      );
    }
  }

  const watchedName = form.watch("name");
  const watchedAmount = form.watch("amount");
  const watchedDate = form.watch("date");
  const normalizedAmount = parseExpenseFormAmount(watchedAmount, isKUom);

  const validation: ExpenseChatValidation | null = parsedDraft
    ? validateDraft({
        ...parsedDraft,
        name: watchedName,
        amount: normalizedAmount?.toString() ?? "",
        date: watchedDate,
      })
    : null;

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

  return {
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
  };
}
