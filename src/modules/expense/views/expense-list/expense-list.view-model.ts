import { BottomSheetModal } from "@gorhom/bottom-sheet";
import { LegendListRef } from "@legendapp/list";
import dayjs from "dayjs";
import { useReducer, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import {
  GestureResponderEvent,
  Keyboard,
  TextInput,
  ToastAndroid,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useExpenses } from "../../hooks";

const THOUSAND = 1000;

export function useExpenseListViewModel() {
  const [page, setPage] = useState(1);
  const listRef = useRef<LegendListRef>(null);
  const bottomSheetRef = useRef<BottomSheetModal>(null);
  const inputExpenseNameRef = useRef<TextInput>(null);
  const inputExpenseAmountRef = useRef<TextInput>(null);
  const [isKUom, toggleIsKUom] = useReducer((prev) => !prev, true);

  const form = useForm({
    defaultValues: {
      name: __DEV__ ? "Sarapan" : "",
      amount: __DEV__ ? "15" : "",
    },
    mode: "onTouched",
  });

  const inset = useSafeAreaInsets();

  const expenses = useExpenses();

  function handleRefresh() {}

  async function handleOnCreateExpenseValid() {
    const { amount, name } = form.getValues();
    const properAmount = isKUom
      ? parseFloat(amount) * THOUSAND
      : parseFloat(amount);

    await expenses.create({
      amount: properAmount,
      date: dayjs().toISOString(),
      name,
      type: "expense",
      category: "Lainnya",
      paymentMethod: "Cash",
    });
    bottomSheetRef.current?.dismiss();
  }

  async function handleCreateExpense(event: GestureResponderEvent) {
    form.handleSubmit(handleOnCreateExpenseValid)(event);
  }

  function handleItemPress() {
    ToastAndroid.show("Hayoo", ToastAndroid.BOTTOM);
  }

  function openSheet() {
    bottomSheetRef.current?.present();
  }

  function handleSheetChanges(index: number) {
    console.log({ index });
    if (index === 0) {
      inputExpenseNameRef.current?.focus();
    } else {
      inputExpenseNameRef.current?.blur();
      if (Keyboard.isVisible()) {
        Keyboard.dismiss();
      }
    }
  }

  // function toggleUom() {}

  return {
    handleRefresh,
    setPage,
    listRef,
    handleCreateExpense,
    inset,
    expense: expenses.expenses,
    handleItemPress,
    bottomSheetRef,
    openSheet,
    handleSheetChanges,
    inputExpenseAmountRef,
    inputExpenseNameRef,
    form,
    isKUom,
    toggleIsKUom,
  };
}
