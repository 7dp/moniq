import { Dimensions } from "react-native";

import { StyleSheet } from "react-native-unistyles";
import { radius } from "./radius";
import { spacing } from "./spacing";

export const commonStyles = StyleSheet.create((theme) => ({
  selfCenter: { alignSelf: "center" },

  selfStart: { alignSelf: "flex-start" },

  bg: {
    backgroundColor: theme.colors.foreground,
  },

  border: {
    borderColor: theme.colors.dimmed,
    borderWidth: 1,
  },

  radius: {
    borderRadius: radius.s,
  },

  colCenter: {
    alignItems: "center",
    flexDirection: "column",
    justifyContent: "center",
  },

  rowCenterV: {
    alignItems: "center",
    flexDirection: "row",
  },

  itemsStart: {
    alignItems: "flex-start",
  },

  itemsEnd: {
    alignItems: "flex-end",
  },

  colCenterV: {
    flexDirection: "column",
    justifyContent: "center",
  },

  row: {
    flexDirection: "row",
  },

  flex: {
    flex: 1,
  },

  flexGrow: {
    flexGrow: 1,
  },

  gap: {
    gap: spacing.l,
  },

  multilineTextInput: {
    paddingVertical: 8,
    height: 144,
    textAlignVertical: "top",
  },

  overflowHidden: {
    overflow: "hidden",
  },

  pad: {
    padding: spacing.l,
  },

  root: {
    backgroundColor: theme.colors.background,
    flex: 1,
  },

  screen: {
    backgroundColor: theme.colors.background,
    flex: 1,
    padding: spacing.l,
  },
}));

export const windowWidth = Dimensions.get("window").width;
export const windowHeight = Dimensions.get("window").height;
