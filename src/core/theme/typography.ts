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
    fontFamily: "Geist-SemiBold",
  },

  heading2: {
    color: theme.colors.typography,
    fontSize: 21,
    fontFamily: "Geist-SemiBold",
  },

  heading3: {
    color: theme.colors.typography,
    fontSize: 18,
    fontFamily: "Geist-SemiBold",
  },

  heading4: {
    color: theme.colors.typography,
    fontSize: 16,
    fontFamily: "Geist-Regular",
  },

  heading5: {
    color: theme.colors.typography,
    fontSize: 13,
    fontFamily: "Geist-Regular",
  },

  heading6: {
    color: theme.colors.typography,
    fontSize: 10,
    fontFamily: "Geist-Regular",
  },

  labelField: {
    color: theme.colors.tint,
    fontFamily: "Geist-Regular",
    fontSize: 14,
  },

  lowEmphasize: {
    color: theme.colors.tint,
  },

  placeholder: {
    color: theme.colors.tint,
    fontSize: 14,
    fontFamily: "Geist-Regular",
  },

  semibold: {
    fontFamily: "Geist-SemiBold",
  },

  bold: {
    fontFamily: "Geist-Bold",
  },

  uppercase: {
    textTransform: "uppercase",
  },
  
  lowercase: {
    textTransform: "lowercase",
  },

  center: {
    textAlign: 'center'
  }
}));
