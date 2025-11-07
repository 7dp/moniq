import { Dimensions, StyleSheet, TextStyle, ViewStyle } from "react-native";

import { radius } from "./radius";
import { spacing } from "./spacing";
import { colors } from "./colors";

export const commonStyles = StyleSheet.create({
  selfCenter: { alignSelf: "center" },

  selfStart: { alignSelf: "flex-start" },

  bg: {
    backgroundColor: colors.cultured,
  } as ViewStyle,

  border: {
    borderColor: colors.black20,
    borderWidth: 1,
  } as ViewStyle,

  radius: {
    borderRadius: radius.s,
  } as ViewStyle,

  colCenter: {
    alignItems: "center",
    flexDirection: "column",
    justifyContent: "center",
  } as ViewStyle,

  rowCenterV: {
    alignItems: "center",
    flexDirection: "row",
  } as ViewStyle,

  colCenterV: {
    flexDirection: "column",
    justifyContent: "center",
  } as ViewStyle,

  row: {
    flexDirection: "row",
  } as ViewStyle,

  flex: {
    flex: 1,
  } as ViewStyle,

  flexGrow: {
    flexGrow: 1,
  } as ViewStyle,

  gap: {
    gap: spacing.l,
  },

  multilineTextInput: {
    paddingVertical: 8,
    height: 144,
    textAlignVertical: "top",
  } as TextStyle,

  overflowHidden: {
    overflow: "hidden",
  },

  pad: {
    padding: spacing.l,
  } as ViewStyle,

  root: {
    backgroundColor: colors.cultured,
    flex: 1,
  } as ViewStyle,

  screen: {
    backgroundColor: colors.cultured,
    flex: 1,
    padding: spacing.l,
  },
});

export const windowWidth = Dimensions.get("window").width;
export const windowHeight = Dimensions.get("window").height;
