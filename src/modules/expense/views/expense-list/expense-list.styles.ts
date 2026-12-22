import { commonStyles, radius, spacing, typography } from "@/core/theme";
import { StyleSheet } from "react-native-unistyles";

export const styles = StyleSheet.create((theme) => ({
  screen: {
    ...commonStyles.flex,
    backgroundColor: theme.colors.background,
  },
  ambientBackground: {
    ...StyleSheet.absoluteFillObject,
  },
  ambientSvg: {
    ...StyleSheet.absoluteFillObject,
  },
  list: {
    backgroundColor: "transparent",
  },
  listHeaderComponent: {
    paddingBottom: spacing.l,
  },
  listViewport: {
    ...commonStyles.flex,
  },
  containerFields: {
    backgroundColor: theme.colors.dimmed,
    borderRadius: 10,
    gap: 1,
    overflow: "hidden",
  },
  createExpenseFab: {
    ...StyleSheet.absoluteFillObject,
    ...commonStyles.bg,
    ...commonStyles.overflowHidden,
    borderRadius: 10,
    backgroundColor: theme.colors.accents.storm,
    height: 58,
    width: 58,
    bottom: spacing["xl"],
    right: spacing["xl"],
    top: undefined,
    left: undefined,
    shadowColor: theme.colors.typography,
    shadowOffset: {
      height: 2,
      width: 0,
    },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
  },
  sheetSurface: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: theme.colors.background,
  },
  sheetHandle: {
    alignItems: "center",
    paddingVertical: spacing.m,
  },
  sheetHandleIndicator: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  sheetView: {
    ...commonStyles.gap,
    ...commonStyles.pad,
    paddingBottom: spacing.l,
    paddingTop: 0,
  },
  dayDetailSheetView: {
    ...commonStyles.gap,
    ...commonStyles.pad,
    paddingBottom: spacing.l,
    paddingTop: 0,
  },
  dayDetailScrollContent: {
    flexGrow: 0,
  },
  dayDetailScrollFill: {
    flex: 1,
  },
  confirmExpenseButtonRounded: {
    ...commonStyles.radius,
    ...commonStyles.overflowHidden,
    height: 48,
    backgroundColor: theme.colors.activeTint,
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
    backgroundColor: theme.colors.foreground,
    paddingVertical: spacing.m,
    paddingHorizontal: spacing.l,
    borderTopWidth: 1,
    borderTopColor: theme.colors.dimmed,
  },
  listItemSeparator: {
    height: 1,
    backgroundColor: theme.colors.background,
  },
  listFooter: {
    ...commonStyles.colCenter,
    paddingVertical: spacing["2xl"],
  },
  headerContainer: {
    ...commonStyles.rowCenterV,
    borderRadius: radius.s,
    backgroundColor: theme.colors.background,
    paddingVertical: spacing.s,
    paddingHorizontal: spacing.m,
  },
  listContentContainer: {
    ...commonStyles.pad,
    backgroundColor: "transparent",
    paddingTop: 0,
    paddingBottom: 100,
  },
  headerTotalSpendText: {
    ...typography.heading5,
    ...typography.lowEmphasize,
  },
  headerTotalSpendContainer: {
    ...commonStyles.rowCenterV,
    gap: spacing["2xs"],
  },
  expenseListByDateContainer: {
    backgroundColor: theme.colors.background,
    borderRadius: radius.md,
    gap: 1,
  },
  headerDateText: {
    ...commonStyles.flex,
    ...typography.heading5,
    ...typography.lowEmphasize,
  },
  containerInfo: {
    ...commonStyles.radius,
    ...commonStyles.overflowHidden,
    backgroundColor: theme.colors.foreground,
    shadowColor: theme.colors.typography,
    shadowOffset: {
      height: 5,
      width: 0,
    },
    shadowOpacity: 0.05,
    shadowRadius: 14,
  },
  containerInfoGradient: {
    ...commonStyles.pad,
    gap: spacing.m,
    paddingTop: spacing.m,
    paddingBottom: 14,
  },
  yAxisText: {
    ...typography.heading5,
    ...typography.description,
  },
  xAxisText: {
    ...typography.heading5,
    ...typography.description,
  },
  bar: {
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.dimmed,
  },
  chartContainer: {
    ...commonStyles.flex,
    ...commonStyles.colCenter,
    backgroundColor: theme.colors.background,
    paddingHorizontal: spacing.s,
    paddingVertical: spacing.m,
    borderRadius: radius.s,
    borderWidth: 1,
    borderColor: theme.colors.dimmed,
  },
  chartTooltip: {
    backgroundColor: theme.colors.activeTint,
    borderRadius: radius.s,
    marginBottom: spacing.s,
    paddingHorizontal: spacing.s,
    paddingVertical: spacing.xs,
  },
  totalSpendMonthContainer: {
    ...commonStyles.rowCenterV,
    ...commonStyles.gap,
    justifyContent: "space-between",
    marginTop: spacing.s,
  },
  containerMonthHeader: {
    ...commonStyles.rowCenterV,
    ...commonStyles.gap,
  },
  containerMonthTitle: {
    ...commonStyles.flex,
  },
  buttonCurrentMonth: {
    ...commonStyles.selfStart,
  },
  buttonCurrentMonthText: {
    ...typography.heading5,
    ...typography.semibold,
    color: theme.colors.activeTint,
  },
  buttonPrevNextMonth: {
    ...commonStyles.row,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    width: 64,
  },
  searchInput: {
    ...typography.heading4,
    backgroundColor: theme.colors.background,
    borderRadius: spacing.s,
    marginBottom: spacing.xl,
    marginTop: spacing.l,
    marginHorizontal: spacing.l,
    paddingHorizontal: spacing.l,
    paddingVertical: 10,
  },
  searchSheet: {
    backgroundColor: theme.colors.foreground,
    borderColor: theme.colors.dimmed,
    borderTopLeftRadius: radius.l,
    borderTopRightRadius: radius.l,
    borderWidth: 1,
  },
  cardMonthStats: {
    ...commonStyles.flex,
    ...commonStyles.radius,
    backgroundColor: theme.colors.foreground,
    borderColor: theme.colors.dimmed,
    borderWidth: StyleSheet.hairlineWidth,
    elevation: 1,
    gap: spacing["2xs"],
    overflow: "hidden",
    paddingVertical: 10,
    paddingHorizontal: spacing.m,
    shadowColor: theme.colors.typography,
    shadowOffset: {
      height: 3,
      width: 0,
    },
    shadowOpacity: 0.04,
    shadowRadius: 10,
  },
  containerStats: {
    ...commonStyles.row,
    ...commonStyles.selfStart,
    gap: spacing.m,
  },
  chartRootContainer: {
    gap: spacing.s,
  },
  buttonNextMonth: {
    marginRight: spacing.xs,
  },
  buttonPrevMonth: {
    marginLeft: spacing.xs,
  },
  containerDayTotal: {
    ...commonStyles.flex,
    gap: spacing.xs,
  },
}));
