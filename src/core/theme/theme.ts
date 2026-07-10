import { StyleSheet } from "react-native-unistyles";

const lightTheme = {
  colors: {
    background: "#F7F6FA",
    foreground: "#FFFFFF",
    typography: "#1F1D2B",
    dimmed: "#E4E1EA",
    tint: "#797386",
    activeTint: "#7774F6",
    link: "#5B6FEA",
    accents: {
      banana: "#E9D66B",
      pumpkin: "#D99155",
      apple: "#CE6D68",
      grass: "#A58BEE",
      storm: "#7289E8",
    },
  },
  gap: (v: number) => v * 8,
} as const;

const darkTheme = {
  colors: {
    background: "#111017",
    foreground: "#1B1924",
    typography: "#F5F3FA",
    dimmed: "#312E3B",
    tint: "#A7A1B5",
    activeTint: "#969BFF",
    link: "#AAB6FF",
    accents: {
      banana: "#E0CD61",
      pumpkin: "#D9965C",
      apple: "#DD7A75",
      grass: "#B29BFF",
      storm: "#93A7FF",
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
