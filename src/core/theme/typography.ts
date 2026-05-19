import { StyleSheet } from "react-native-unistyles";

export const typography = StyleSheet.create((theme) => ({
  light: {
    color: theme.colors.background,
  },

  description: {
    color: theme.colors.tint,
  },

  error: {
    color: theme.colors.accents.apple,
  },

  heading1: {
    color: theme.colors.typography,
    fontSize: 24,
    fontFamily: "WorkSans-SemiBold",
  },

  heading2: {
    color: theme.colors.typography,
    fontSize: 21,
    fontFamily: "WorkSans-SemiBold",
  },

  heading3: {
    color: theme.colors.typography,
    fontSize: 18,
    fontFamily: "WorkSans-SemiBold",
  },

  heading4: {
    color: theme.colors.typography,
    fontSize: 16,
    fontFamily: "WorkSans-Regular",
  },

  heading5: {
    color: theme.colors.typography,
    fontSize: 13,
    fontFamily: "WorkSans-Regular",
  },

  heading6: {
    color: theme.colors.typography,
    fontSize: 10,
    fontFamily: "WorkSans-Regular",
  },

  labelField: {
    color: theme.colors.tint,
    fontFamily: "WorkSans-Regular",
    fontSize: 14,
  },

  lowEmphasize: {
    color: theme.colors.tint,
  },

  placeholder: {
    color: theme.colors.tint,
    fontSize: 14,
    fontFamily: "WorkSans-Regular",
  },

  semibold: {
    fontFamily: "WorkSans-SemiBold",
  },

  bold: {
    fontFamily: "WorkSans-Bold",
  },

  medium: {
    fontFamily: "WorkSans-Medium",
  },
}));
