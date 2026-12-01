import dayjs from "dayjs";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  DEFAULT_DATE_NOTE,
  type ExpenseChatDraft,
  type ExpenseChatValidation,
  validateDraft,
} from "../../domain";

export type ExpenseChatFormValues = {
  name: string;
  amount: string;
  date: string;
};

const THOUSAND = 1000;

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

  function formatThousandsInput(value: number) {
    const amountInThousands = value / THOUSAND;

    if (Number.isInteger(amountInThousands)) {
      return amountInThousands.toString();
    }

    return amountInThousands.toString().replace(/(\.\d*?)0+$/, "$1");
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
    const currentAmountValue = normalizeFormAmount(currentAmount, isKUom);

    setIsKUom(nextIsKUom);

    if (currentAmountValue !== null) {
      form.setValue(
        "amount",
        formatAmountForInput(currentAmountValue, nextIsKUom),
      );
    }
  }

  const watchedName = form.watch("name");
  const watchedAmount = form.watch("amount");
  const watchedDate = form.watch("date");
  const normalizedAmount = normalizeFormAmount(watchedAmount, isKUom);

  const validation: ExpenseChatValidation | null = parsedDraft
    ? validateDraft({
        ...parsedDraft,
        name: watchedName,
        amount: normalizedAmount?.toString() ?? watchedAmount,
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
