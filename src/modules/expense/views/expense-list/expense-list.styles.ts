import {
  colors,
  commonStyles,
  radius,
  spacing,
  typography,
} from "@/core/theme";
import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  createExpenseFab: {
    ...StyleSheet.absoluteFillObject,
    ...commonStyles.bg,
    ...commonStyles.overflowHidden,
    borderRadius: 10,
    backgroundColor: "#8896cdff",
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
    ...commonStyles.radius,
    ...commonStyles.flex,
    ...typography.heading4,
    backgroundColor: colors.brightGray,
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
    ...commonStyles.radius,
    ...commonStyles.flex,
    ...commonStyles.gap,
    ...commonStyles.rowCenterV,
    backgroundColor: colors.brightGray,
    paddingHorizontal: spacing.m,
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
    paddingTop: 0,
  },
  dayDetailSheetView: {
    ...commonStyles.gap,
    ...commonStyles.pad,
    paddingBottom: 72,
    paddingTop: 0,
  },
  confirmExpenseButtonRounded: {
    ...commonStyles.radius,
    ...commonStyles.overflowHidden,
    height: 48,
    backgroundColor: colors.black,
  },
  confirmExpenseButton: {
    ...commonStyles.colCenter,
    ...commonStyles.flex,
  },
  confirmExpenseButtonContent: {
    ...commonStyles.rowCenterV,
    gap: spacing.xs,
  },
  footerContainer: {
    ...commonStyles.radius,
    backgroundColor: colors.white,
    paddingVertical: spacing.m,
    paddingHorizontal: spacing.l,
    borderTopWidth: 1,
    borderTopColor: colors.black05,
  },
  listItemSeparator: {
    height: 1,
    backgroundColor: colors.brightGray,
  },
  listFooter: {
    ...commonStyles.colCenter,
    paddingVertical: spacing["2xl"],
  },
  headerContainer: {
    ...commonStyles.rowCenterV,
    backgroundColor: colors.brightGray,
    paddingTop: spacing.l,
    paddingBottom: 10,
    paddingHorizontal: spacing.m,
  },
  listContentContainer: {
    ...commonStyles.pad,
    backgroundColor: colors.brightGray,
    paddingTop: 0,
  },
  headerTotalSpendText: {
    ...typography.heading5,
    ...typography.semibold,
    ...typography.description,
  },
  filterExpensesText: {
    ...typography.heading4,
    ...typography.semibold,
  },
  headerTotalSpendContainer: {
    ...commonStyles.rowCenterV,
    gap: spacing["2xs"],
  },
  filterExpensesContainer: {
    ...commonStyles.rowCenterV,
    ...commonStyles.selfStart,
    gap: spacing.xs,
  },
  expenseListByDateContainer: {
    backgroundColor: colors.brightGray,
    borderRadius: radius.md,
    gap: 1,
  },
  headerDateText: {
    ...commonStyles.flex,
    ...typography.heading4,
    ...typography.semibold,
  },
});
