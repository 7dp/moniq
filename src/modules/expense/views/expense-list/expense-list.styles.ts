import { colors, commonStyles, spacing, typography } from "@/core/theme";
import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  createExpenseFab: {
    ...StyleSheet.absoluteFillObject,
    ...commonStyles.radius,
    ...commonStyles.colCenter,
    ...commonStyles.bg,
    ...commonStyles.overflowHidden,
    height: 58,
    width: 58,
    bottom: spacing["xl"],
    right: spacing["xl"],
    top: undefined,
    left: undefined,
    shadowColor: colors.black50,
    shadowOffset: {
      height: 2,
      width: 0,
    },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
  },
  expenseAmountInput: {
    ...commonStyles.bg,
    ...commonStyles.radius,
    ...commonStyles.flex,
    ...typography.heading4,
    height: 56,
    borderWidth: 1,
    borderColor: colors.black05,
    paddingHorizontal: spacing.m,
    fontSize: 17,
  },
  expenseAmountInputContainer: {
    ...commonStyles.flex,
    ...commonStyles.rowCenterV,
    gap: spacing.m,
  },
  sheetView: {
    ...commonStyles.gap,
    ...commonStyles.pad,
    paddingBottom: 56,
  },
  confirmExpenseButton: {
    ...commonStyles.colCenter,
    ...commonStyles.radius,
    ...commonStyles.overflowHidden,
    backgroundColor: colors.black85,
    height: 56,
  },
  confirmExpenseButtonContent: {
    ...commonStyles.rowCenterV,
    gap: spacing.xs,
  },
});
