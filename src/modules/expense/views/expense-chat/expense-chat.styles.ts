import {
  colors,
  commonStyles,
  radius,
  spacing,
  typography,
} from "@/core/theme";
import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  containerFields: {
    backgroundColor: colors.lightGray,
    borderRadius: 10,
    gap: 1,
    overflow: "hidden",
  },

  screen: {
    flex: 1,
    backgroundColor: colors.brightGray,
  },

  keyboardContainer: {
    flex: 1,
  },

  content: {
    ...commonStyles.pad,
    gap: spacing.s,
  },

  emptyState: {
    backgroundColor: colors.white,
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
    backgroundColor: colors.cultured,
    borderRadius: radius.l,
    borderWidth: 1,
    borderColor: colors.black10,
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
    backgroundColor: colors.black,
    borderRadius: radius.l,
    borderBottomRightRadius: radius.s,
    maxWidth: "90%",
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.s,
  },

  bubbleAssistant: {
    backgroundColor: colors.white,
    borderRadius: radius.l,
    borderBottomLeftRadius: radius.s,
    borderWidth: 1,
    borderColor: colors.black10,
    maxWidth: "95%",
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.s,
  },

  previewCard: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.black10,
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
    backgroundColor: colors.cultured,
    borderRadius: radius.l,
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.xs,
  },

  badgeDanger: {
    backgroundColor: "#ffe6e3",
  },

  saveButton: {
    alignItems: "center",
    backgroundColor: colors.black,
    borderRadius: radius.md,
    paddingVertical: spacing.m,
  },

  saveButtonDisabled: {
    backgroundColor: colors.black30,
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
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.brightGray,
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
    backgroundColor: colors.purple,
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
});
