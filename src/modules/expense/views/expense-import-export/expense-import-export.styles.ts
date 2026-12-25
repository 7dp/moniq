import { radius, spacing, typography } from "@/core/theme";
import { StyleSheet } from "react-native-unistyles";

export const styles = StyleSheet.create((theme) => ({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    padding: spacing.xl,
    gap: spacing.m,
    backgroundColor: theme.colors.background,
  },
  title: typography.heading2,
  text: typography.heading5,
  previewTitle: typography.heading3,
  preview: {
    gap: spacing.s,
    marginTop: spacing.xl,
  },
  loading: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.s,
  },
  buttonRounded: {
    marginVertical: spacing.xs,
    borderRadius: radius.md,
    overflow: "hidden",
    backgroundColor: theme.colors.activeTint,
  },
  button: {
    padding: spacing.l,
  },
  buttonText: {
    ...typography.semibold,
    color: theme.colors.typography,
  },
  error: typography.error,
}));
