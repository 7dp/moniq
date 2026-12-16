import { BottomSheetTextInput } from "@gorhom/bottom-sheet";
import React, { Ref, type ElementRef } from "react";
import { TextInput, TextInputProps } from "react-native";
import { useUnistyles } from "react-native-unistyles";
import { styles } from "./expense-draft.styles";

type ExpenseDraftInputVariant = "default" | "date";

type Props = TextInputProps & {
  inputComponent: typeof TextInput | typeof BottomSheetTextInput;
  ref?: Ref<TextInput> | Ref<ElementRef<typeof BottomSheetTextInput>> | null;
  variant?: ExpenseDraftInputVariant;
};

export function ExpenseDraftInput({
  inputComponent: InputComponent,
  ref,
  variant = "default",
  ...restProps
}: Props) {
  const { theme } = useUnistyles();
  const inputProps: TextInputProps = {
    cursorColor: theme.colors.accents.storm,
    placeholderTextColor: theme.colors.tint,
    selectionColor: theme.colors.accents.storm,
    selectionHandleColor: theme.colors.accents.storm,
    style:
      variant === "date" ? styles.datePickerInput : styles.expenseAmountInput,
    underlineColorAndroid: "transparent",
    ...restProps,
  };

  if (InputComponent === BottomSheetTextInput) {
    return (
      <BottomSheetTextInput
        {...inputProps}
        ref={ref as Ref<ElementRef<typeof BottomSheetTextInput>>}
      />
    );
  }

  return <TextInput {...inputProps} ref={ref as Ref<TextInput>} />;
}
