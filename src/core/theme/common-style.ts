import { Dimensions, StyleSheet, TextStyle, ViewStyle } from "react-native";

import { colors } from "./colors";
import { radius } from "./radius";
import { spacing } from "./spacing";

export const commonStyles = StyleSheet.create({
  selfCenter: { alignSelf: "center" },

  selfStart: { alignSelf: "flex-start" },

  bg: {
    backgroundColor: colors.brightGray,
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
    backgroundColor: colors.brightGray,
    flex: 1,
  } as ViewStyle,

  screen: {
    backgroundColor: colors.brightGray,
    flex: 1,
    padding: spacing.l,
  },
});

export const windowWidth = Dimensions.get("window").width;
export const windowHeight = Dimensions.get("window").height;
