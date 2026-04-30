import { colors } from "@/core/theme";
import { BottomSheetTextInput } from "@gorhom/bottom-sheet";
import React, { Ref } from "react";
import { TextInput, TextInputProps } from "react-native";
import { styles } from "../expense-list.styles";

type ExpenseDraftInputVariant = "default" | "date";

type Props = TextInputProps & {
  inputComponent: typeof TextInput | typeof BottomSheetTextInput;
  ref?: Ref<TextInput | null | undefined> | null;
  variant?: ExpenseDraftInputVariant;
};

export function ExpenseDraftInput({
  inputComponent: InputComponent,
  ref,
  variant = "default",
  ...restProps
}: Props) {
  return (
    <InputComponent
      cursorColor={colors.purple}
      placeholderTextColor={colors.black30}
      selectionColor={colors.purple}
      selectionHandleColor={colors.purple}
      style={
        variant === "date" ? styles.datePickerInput : styles.expenseAmountInput
      }
      underlineColorAndroid={colors.transparent}
      ref={ref}
      {...restProps}
    />
  );
}
