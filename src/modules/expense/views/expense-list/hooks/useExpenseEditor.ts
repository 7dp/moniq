import dayjs from "dayjs";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  formatExpenseFormAmount,
  parseExpenseFormAmount,
  type Expense,
  type ExpenseFormValues,
} from "../../../domain";

export function useExpenseEditor() {
  const form = useForm<ExpenseFormValues>({
    defaultValues: {
      name: "",
      amount: "",
      date: dayjs().toISOString(),
    },
    mode: "onTouched",
  });

  const [isKUom, setIsKUom] = useState(true);
  const [editedItem, setEditedItem] = useState<Expense | null>(null);
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

  function toggleIsKUom() {
    const amount = parseExpenseFormAmount(form.getValues("amount"), isKUom);
    const nextIsKUom = !isKUom;
    setIsKUom(nextIsKUom);
    if (amount !== null) {
      form.setValue("amount", formatExpenseFormAmount(amount, nextIsKUom));
    }
  }

  function editExpense(item: Expense) {
    setEditedItem(item);

    form.setValue("name", item.name);
    form.setValue("amount", formatExpenseFormAmount(item.amount, isKUom));
    form.setValue("date", dayjs(item.date).format());
  }

  function resetEditor() {
    setEditedItem(null);

    form.reset({
      name: "",
      amount: "",
      date: dayjs().toISOString(),
    });
  }

  function setExpenseDate(date: string) {
    form.setValue("date", date);
  }

  return {
    form,
    isKUom,
    toggleIsKUom,
    editedItem,
    isDatePickerOpen,
    setIsDatePickerOpen,
    editExpense,
    resetEditor,
    setExpenseDate,
  };
}
