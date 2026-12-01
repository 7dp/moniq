import dayjs from "dayjs";
import { useReducer, useState } from "react";
import { useForm } from "react-hook-form";
import type { Expense } from "../../db";
import type { ExpenseFormValues } from "../../domain";

const THOUSAND = 1000;

export function useExpenseEditor() {
  const form = useForm<ExpenseFormValues>({
    defaultValues: {
      name: "",
      amount: "",
      date: dayjs().toISOString(),
    },
    mode: "onTouched",
  });

  const [isKUom, toggleIsKUom] = useReducer((prev) => !prev, true);
  const [editedItem, setEditedItem] = useState<Expense | null>(null);
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

  function editExpense(item: Expense) {
    setEditedItem(item);

    form.setValue("name", item.name);
    form.setValue(
      "amount",
      isKUom ? (item.amount / THOUSAND).toString() : item.amount.toString(),
    );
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
