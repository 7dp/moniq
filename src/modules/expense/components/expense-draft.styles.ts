import { commonStyles, spacing, typography } from "@/core/theme";
import { StyleSheet } from "react-native-unistyles";

export const styles = StyleSheet.create((theme) => ({
  expenseAmountInput: {
    ...commonStyles.bg,
    ...commonStyles.flex,
    ...typography.heading4,
    height: 48,
    paddingHorizontal: spacing.m,
    fontSize: 17,
  },
  datePickerInput: {
    ...commonStyles.flex,
    ...typography.heading4,
    fontSize: 17,
    height: 48,
  },
  datePickerInputContainer: {
    ...commonStyles.bg,
    ...commonStyles.flex,
    ...commonStyles.gap,
    ...commonStyles.rowCenterV,
    paddingHorizontal: spacing.m,
  },
  expenseAmountInputContainer: {
    ...commonStyles.bg,
    ...commonStyles.flex,
    ...commonStyles.rowCenterV,
    gap: spacing.m,
  },
  amountUnitButton: {
    alignItems: "center",
    height: "100%",
    justifyContent: "center",
    minWidth: 40,
  },
}));
