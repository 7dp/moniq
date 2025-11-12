import { StyleSheet, TextStyle } from "react-native";
import { colors } from "./colors";

export const typography = StyleSheet.create({
  light: {
    color: colors.cultured,
  },

  description: {
    color: colors.black50,
  } as TextStyle,

  error: {
    color: colors.red,
  },

  heading1: {
    color: colors.black,
    fontSize: 24,
    fontFamily: "WorkSans-SemiBold",
  } as TextStyle,

  heading2: {
    color: colors.black,
    fontSize: 21,
    fontFamily: "WorkSans-SemiBold",
  } as TextStyle,

  heading3: {
    color: colors.black,
    fontSize: 18,
    fontFamily: "WorkSans-SemiBold",
  } as TextStyle,

  heading4: {
    color: colors.black,
    fontSize: 16,
    fontFamily: "WorkSans-Regular",
  } as TextStyle,

  heading5: {
    color: colors.black,
    fontSize: 13,
    fontFamily: "WorkSans-Regular",
  } as TextStyle,

  heading6: {
    color: colors.black,
    fontSize: 10,
    fontFamily: "WorkSans-Regular",
  } as TextStyle,

  labelField: {
    color: colors.black50,
    fontFamily: "WorkSans-Regular",
    fontSize: 14,
  },

  lowEmphasize: {
    color: colors.black30,
  },

  placeholder: {
    color: colors.black30,
    fontSize: 14,
    fontFamily: "WorkSans-Regular",
  } as TextStyle,

  semibold: {
    fontFamily: "WorkSans-SemiBold",
  },

  bold: {
    fontFamily: "WorkSans-Bold",
  },
  
  medium: {
    fontFamily: "WorkSans-Medium",
  },
});
