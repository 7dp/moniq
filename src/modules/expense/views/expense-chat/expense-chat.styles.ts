import {
  commonStyles,
  radius,
  spacing,
  typography,
} from "@/core/theme";
import { StyleSheet } from "react-native-unistyles";

export const styles = StyleSheet.create((theme) => ({
  containerFields: {
    backgroundColor: theme.colors.dimmed,
    borderRadius: 10,
    gap: 1,
    overflow: "hidden",
  },

  screen: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },

  keyboardContainer: {
    flex: 1,
  },

  content: {
    ...commonStyles.pad,
    gap: spacing.s,
  },

  emptyState: {
    backgroundColor: theme.colors.foreground,
    borderRadius: radius.md,
    padding: spacing.l,
    gap: spacing.s,
  },

  examplesContainer: {
    ...commonStyles.row,
    flexWrap: "wrap",
    gap: spacing.s,
    marginTop: spacing.s,
  },

  exampleChip: {
    backgroundColor: theme.colors.background,
    borderRadius: radius.l,
    borderWidth: 1,
    borderColor: theme.colors.dimmed,
    paddingHorizontal: spacing.m,
    paddingVertical: 6,
  },

  messageRowUser: {
    alignItems: "flex-end",
  },

  messageRowAssistant: {
    alignItems: "flex-start",
  },

  bubbleUser: {
    backgroundColor: theme.colors.activeTint,
    borderRadius: radius.l,
    borderBottomRightRadius: radius.s,
    maxWidth: "90%",
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.s,
  },

  bubbleAssistant: {
    backgroundColor: theme.colors.foreground,
    borderRadius: radius.l,
    borderBottomLeftRadius: radius.s,
    borderWidth: 1,
    borderColor: theme.colors.dimmed,
    maxWidth: "95%",
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.s,
  },

  previewCard: {
    backgroundColor: theme.colors.foreground,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: theme.colors.dimmed,
    padding: spacing.l,
    gap: spacing.m,
  },

  notesList: {
    gap: spacing.xs,
  },

  statusRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.s,
  },

  badge: {
    backgroundColor: theme.colors.background,
    borderRadius: radius.l,
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.xs,
  },

  badgeDanger: {
    backgroundColor: theme.colors.accents.apple,
  },

  saveButton: {
    alignItems: "center",
    backgroundColor: theme.colors.activeTint,
    borderRadius: radius.md,
    paddingVertical: spacing.m,
  },

  saveButtonDisabled: {
    backgroundColor: theme.colors.dimmed,
  },

  stickyView: {
    bottom: 0,
    left: 0,
    position: "absolute",
    right: 0,
  },

  composerActions: {
    ...commonStyles.row,
    alignItems: "flex-end",
    backgroundColor: theme.colors.foreground,
    borderWidth: 1,
    borderColor: theme.colors.dimmed,
    borderRadius: 26,
    gap: spacing.s,
    marginBottom: spacing.m,
    marginHorizontal: spacing.m,
    paddingLeft: spacing.s,
    paddingRight: 3,
    paddingVertical: 3,
  },

  composerInput: {
    ...commonStyles.flex,
    ...typography.heading4,
    textAlignVertical: "top",
    maxHeight: 135,
  },

  squircleContainer: {
    ...commonStyles.overflowHidden,
    backgroundColor: theme.colors.accents.storm,
    borderRadius: 21,
    bottom: 1,
    height: 42,
    width: 56,
  },

  sendButton: {
    ...commonStyles.colCenter,
    ...commonStyles.flex,
    paddingLeft: spacing.xs,
  },
}));
