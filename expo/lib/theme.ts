import AsyncStorage from "@react-native-async-storage/async-storage";
import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
// RentLink: clear sky-blue actions, a warm rent plate and dark navy ink.
export const palette = {
  light: {
    background: "#f7faff",
    foreground: "#182538",
    card: "#ffffff",
    cardForeground: "#182538",
    primary: "#2563eb",
    primaryForeground: "#ffffff",
    secondary: "#e8f2ff",
    secondaryForeground: "#182538",
    muted: "#f0f5fb",
    mutedForeground: "#40536c",
    destructive: "#c62828",
    destructiveForeground: "#ffffff",
    border: "#dbe6f3",
    input: "#f0f5fb",
    plate: "#f5c45a",
    plateForeground: "#352809",
    heart: "#d64545",
  },
  dark: {
    background: "#0d1522",
    foreground: "#f1f6fc",
    card: "#131f2e",
    cardForeground: "#f1f6fc",
    primary: "#78b5ff",
    primaryForeground: "#0b1c32",
    secondary: "#1d2d42",
    secondaryForeground: "#f1f6fc",
    muted: "#1d2d42",
    mutedForeground: "#b8c8da",
    destructive: "#ff7b72",
    destructiveForeground: "#310b09",
    border: "#2a3b50",
    input: "#1b2a3d",
    plate: "#f5c45a",
    plateForeground: "#352809",
    heart: "#ff8a80",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

const COLOR_SCHEME_PREFERENCE = "rentlink.color-scheme";

export async function restoreColorScheme(fallback: ColorScheme | "system"): Promise<void> {
  const saved = await AsyncStorage.getItem(COLOR_SCHEME_PREFERENCE);
  colorScheme.set(saved === "light" || saved === "dark" ? saved : fallback);
}

export async function persistColorScheme(scheme: ColorScheme): Promise<void> {
  await AsyncStorage.setItem(COLOR_SCHEME_PREFERENCE, scheme);
  colorScheme.set(scheme);
}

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
