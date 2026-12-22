import type { Ref } from "react";
import { TextInput, type TextInputProps } from "react-native";
import { useUnistyles } from "react-native-unistyles";
import { styles } from "./expense-draft.styles";

type ExpenseDraftInputVariant = "default" | "date";

type Props = TextInputProps & {
  inputComponent: typeof TextInput;
  ref?: Ref<TextInput> | null;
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

  return <InputComponent {...inputProps} ref={ref} />;
}
