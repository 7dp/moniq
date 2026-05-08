import { colors, typography } from "@/core/theme";
import { Feather } from "@expo/vector-icons";
import React, { ReactNode } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { styles } from "../expense-list.styles";

type ExpenseDraftFieldsProps = {
  nameInput: ReactNode;
  amountInput: ReactNode;
  dateInput: ReactNode;
  onDatePress: () => void;
  amountUnitLabel?: string;
  onAmountUnitPress?: () => void;
};

// TODO: remove this abstraction and just use Compound Component concept
export function ExpenseDraftFields({
  nameInput,
  amountInput,
  dateInput,
  onDatePress,
  amountUnitLabel,
  onAmountUnitPress,
}: ExpenseDraftFieldsProps) {
  return (
    <>
      {nameInput}

      <View style={styles.expenseAmountInputContainer}>
        {amountInput}
        {amountUnitLabel ? (
          onAmountUnitPress ? (
            <TouchableOpacity
              onPress={onAmountUnitPress}
              style={styles.amountUnitButton}
            >
              <Text style={[typography.heading2, { color: colors.black50 }]}>
                {amountUnitLabel}
              </Text>
            </TouchableOpacity>
          ) : (
            <Text
              style={[
                styles.amountUnitButton,
                typography.heading2,
                { color: colors.black50 },
              ]}
            >
              {amountUnitLabel}
            </Text>
          )
        ) : null}
      </View>

      <TouchableOpacity onPress={onDatePress}>
        <View pointerEvents="none" style={styles.datePickerInputContainer}>
          {dateInput}
          <Feather name="clock" size={18} color={colors.black50} />
        </View>
      </TouchableOpacity>
    </>
  );
}
