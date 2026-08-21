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
  gradients: {
    statCard: ["#FFFFFF", "#EFECFB"],
    chartPanel: ["#FFFFFF", "#EAE5FF"],
  },
  gap: (v: number) => v * 8,
} as const;

const darkTheme = {
  colors: {
    background: "#111017",
    foreground: "#181C27",
    typography: "#F5F3FA",
    dimmed: "#2F3545",
    tint: "#A4ABBC",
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
  gradients: {
    statCard: ["#252B3C", "#1A1D2A"],
    chartPanel: ["#25283A", "#171923"],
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
  // Unistyles requires these empty declaration-merging interfaces.
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  export interface UnistylesThemes extends AppThemes {}
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  export interface UnistylesBreakpoints extends AppBreakpoints {}
}

StyleSheet.configure({
  settings: {
    adaptiveThemes: true,
  },
  themes: {
    ...appThemes,
  },
  breakpoints,
});
