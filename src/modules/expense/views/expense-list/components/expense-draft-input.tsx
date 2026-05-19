import { BottomSheetTextInput } from "@gorhom/bottom-sheet";
import React, { Ref } from "react";
import { TextInput, TextInputProps } from "react-native";
import { useUnistyles } from "react-native-unistyles";
import { styles } from "../expense-list.styles";

type ExpenseDraftInputVariant = "default" | "date";

type Props = TextInputProps & {
  inputComponent: typeof TextInput | typeof BottomSheetTextInput;
  ref?: Ref<unknown> | null;
  variant?: ExpenseDraftInputVariant;
};

export function ExpenseDraftInput({
  inputComponent: InputComponent,
  ref,
  variant = "default",
  ...restProps
}: Props) {
  const { theme } = useUnistyles();
  const Input = InputComponent as React.ElementType<
    TextInputProps & { ref?: Ref<unknown> }
  >;

  return (
    <Input
      cursorColor={theme.colors.accents.storm}
      placeholderTextColor={theme.colors.tint}
      selectionColor={theme.colors.accents.storm}
      selectionHandleColor={theme.colors.accents.storm}
      style={
        variant === "date" ? styles.datePickerInput : styles.expenseAmountInput
      }
      underlineColorAndroid="transparent"
      ref={ref ?? undefined}
      {...restProps}
    />
  );
}
