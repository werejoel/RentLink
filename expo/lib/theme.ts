import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
// RentLink: lake teal for actions, a marigold sign plate for every rent price, teal-black ink.
export const palette = {
  light: {
    background: "#f7fafa",
    foreground: "#0e2224",
    card: "#ffffff",
    cardForeground: "#0e2224",
    primary: "#0b6e75",
    primaryForeground: "#ffffff",
    secondary: "#e6eeee",
    secondaryForeground: "#0e2224",
    muted: "#e6eeee",
    mutedForeground: "#4e6164",
    destructive: "#c8231b",
    destructiveForeground: "#ffffff",
    border: "#dde6e6",
    input: "#e6eeee",
    plate: "#ffc233",
    plateForeground: "#1b1300",
    heart: "#e23d34",
  },
  dark: {
    background: "#081416",
    foreground: "#eef6f5",
    card: "#112224",
    cardForeground: "#eef6f5",
    primary: "#4cc9c0",
    primaryForeground: "#04201f",
    secondary: "#1b2f31",
    secondaryForeground: "#eef6f5",
    muted: "#1b2f31",
    mutedForeground: "#9db3b4",
    destructive: "#ff6b5e",
    destructiveForeground: "#2a0500",
    border: "#233a3c",
    input: "#1b2f31",
    plate: "#ffc233",
    plateForeground: "#1b1300",
    heart: "#ff7066",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
