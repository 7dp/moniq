import { StyleSheet } from "react-native-unistyles";

const lightTheme = {
  colors: {
    background: "#FAF6EF",
    foreground: "#EFE6DC",
    typography: "#2F261E",
    dimmed: "#DED2C4",
    tint: "#7C6A58",
    activeTint: "#5F7161",
    link: "#5B6F95",
    accents: {
      banana: "#EADFA4",
      pumpkin: "#E5AD78",
      apple: "#D9827E",
      grass: "#A8B985",
      storm: "#8E9BC7",
    },
  },
  gap: (v: number) => v * 8,
} as const;

const darkTheme = {
  colors: {
    background: "#1F1B17",
    foreground: "#2B2520",
    typography: "#F1E8DC",
    dimmed: "#4A4138",
    tint: "#B8A998",
    activeTint: "#D7C6AF",
    link: "#A7B8D8",
    accents: {
      banana: "#D8C978",
      pumpkin: "#CF8E5F",
      apple: "#C97872",
      grass: "#8FA36F",
      storm: "#8F9BC4",
    },
  },
  gap: (v: number) => v * 8,
} as const;

const appThemes = {
  light: lightTheme,
  dark: darkTheme,
};

const breakpoints = {
  xs: 0,
  sm: 300,
  md: 500,
  lg: 800,
  xl: 1200,
};

type AppBreakpoints = typeof breakpoints;
type AppThemes = typeof appThemes;

declare module "react-native-unistyles" {
  export interface UnistylesThemes extends AppThemes {}
  export interface UnistylesBreakpoints extends AppBreakpoints {}
}

StyleSheet.configure({
  settings: {
    adaptiveThemes: true,
  },
  themes: {
    light: lightTheme,
    dark: darkTheme,
  },
  breakpoints,
});
