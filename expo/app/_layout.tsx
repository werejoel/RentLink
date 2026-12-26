// Gesture handler must load before navigation modules (Expo Router requirement).
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "../global.css";
import Constants from "expo-constants";
import { Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { colorScheme } from "nativewind";
import { useEffect, useLayoutEffect, useState } from "react";
import { Platform, useWindowDimensions, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { SimulatorGuard } from "../components/simulator-guard";
import { platformStackOptions } from "../components/native/stackOptions";
import { OSBridge } from "../components/os/OSBridge";
import { ExpandHost } from "../components/ui/ExpandCard";
import { ReduceMotionSync, useEntranceReady } from "../lib/motion";
import { navigationThemes, restoreColorScheme, useAppColorScheme } from "../lib/theme";
import { ToastHost } from "../components/ui/Toast";
import { ApiUpdateGate } from "../components/api-update-gate";
import { AccountProvider } from "../lib/account";
import { palette } from "../lib/theme";
import { DesktopSidebar } from "../components/desktop-sidebar";
import { WEB_SIDEBAR_BREAKPOINT } from "../lib/layout";

// Only Quick view has a document; the phone's type check has no DOM types.
declare const document: {
  documentElement: { classList: { toggle(token: string, force?: boolean): void } };
};

const userInterfaceStyle = Constants.expoConfig?.userInterfaceStyle ?? "light";
const defaultColorScheme = userInterfaceStyle === "automatic" ? "system" : userInterfaceStyle;

// A screen opened directly by a reload gets the home screen under it, so back works.
// Resolved from existing routes: an anchor naming a missing route throws on launch.
const homeRoutes =
  __DEV__ && Platform.OS === "web"
    ? require.context("./", true, /^\.\/(?:(?:\([^/]+\)\/)?index|\([^/]+\)\/_layout)\.[jt]sx?$/)
    : null;

/** Returns the route name of the app's home screen, or undefined when there is no single one. */
function findHomeRoute(routeFiles: string[]): string | undefined {
  const groups = routeFiles
    .filter((file) => /\/index\.[jt]sx?$/.test(file))
    .map((file) => /^\.\/(\([^/]+\))\//.exec(file)?.[1]);
  if (groups.includes(undefined)) return "index";
  if (groups.length !== 1) return undefined;
  // A group without its own _layout names its home route "(group)/index".
  const group = groups[0];
  // Expo Router splits an array group such as "(home,search)" into routes named per member.
  if (group?.includes(",")) return undefined;
  return routeFiles.some((file) => file.startsWith(`./${group}/_layout.`)) ? group : `${group}/index`;
}

export const unstable_settings = {
  get anchor() {
    return homeRoutes ? findHomeRoute(homeRoutes.keys()) : undefined;
  },
};

export default function RootLayout() {
  const scheme = useAppColorScheme();
  const entranceReady = useEntranceReady();
  const { width } = useWindowDimensions();
  const [themeReady, setThemeReady] = useState(false);
  const colors = palette[scheme];
  const sidebarVisible = Platform.OS === "web" && width >= WEB_SIDEBAR_BREAKPOINT;
  // Screens with a title bar: the bar takes the screen's ground, and its buttons the brand blue.
  const headed = {
    headerShown: true,
    headerShadowVisible: false,
    headerBackButtonDisplayMode: "minimal",
    headerTintColor: colors.primary,
    headerTitleStyle: { color: colors.foreground },
    ...(Platform.OS === "web" ? { headerStyle: { backgroundColor: colors.background } } : {}),
  } as const;

  useEffect(() => {
    let active = true;
    void restoreColorScheme(defaultColorScheme)
      .catch((error: unknown) => {
        console.error("[Theme] Could not restore the saved appearance.", error);
        colorScheme.set(defaultColorScheme);
      })
      .finally(() => {
        if (active) setThemeReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useLayoutEffect(() => {
    // NativeWind's web store follows the OS while unpinned but only toggles <html>'s `dark` class from set().
    if (Platform.OS !== "web") return;
    document.documentElement.classList.toggle("dark", scheme === "dark");
  }, [scheme]);

  // A few milliseconds on Android and web, while storage answers which screens have had their entrance.
  if (!entranceReady || !themeReady) return null;

  return (
    // Native gesture components need this root, and Expo Router does not provide it.
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <SimulatorGuard>
          <ThemeProvider value={navigationThemes[scheme]}>
            <ReduceMotionSync />
            <OSBridge />
            <StatusBar style={scheme === "dark" ? "light" : "dark"} />
            <ApiUpdateGate>
              <AccountProvider>
                <ExpandHost>
                  <View style={{ flex: 1, flexDirection: "row", backgroundColor: colors.background }}>
                    {sidebarVisible ? <DesktopSidebar compact={width < 960} /> : null}
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Stack screenOptions={{ headerShown: false, ...platformStackOptions, contentStyle: { backgroundColor: colors.background } }}>
                        <Stack.Screen name="(tabs)" />
                        <Stack.Screen name="property/[id]" />
                        <Stack.Screen name="sign-in" options={{ ...headed, presentation: "modal", title: "Your account" }} />
                        <Stack.Screen name="filters" options={{ ...headed, presentation: "modal", title: "Filters" }} />
                        <Stack.Screen name="enquire/[id]" options={{ ...headed, presentation: "modal", title: "Enquire" }} />
                        <Stack.Screen name="report/[id]" options={{ ...headed, presentation: "modal", title: "Report listing" }} />
                        <Stack.Screen name="moderate/[id]" options={{ ...headed, presentation: "modal", title: "Review listing" }} />
                        <Stack.Screen name="delete-account" options={{ ...headed, presentation: "modal", title: "Delete account" }} />
                        <Stack.Screen name="edit-profile" options={{ ...headed, title: "Edit profile" }} />
                        <Stack.Screen name="my-listings" options={{ ...headed, title: "My listings" }} />
                        <Stack.Screen name="listing-form" options={{ ...headed, title: "Listing" }} />
                        <Stack.Screen name="review-queue" options={{ ...headed, title: "Review queue" }} />
                        <Stack.Screen name="privacy" options={{ ...headed, title: "Privacy and safety" }} />
                      </Stack>
                    </View>
                  </View>
                </ExpandHost>
              </AccountProvider>
            </ApiUpdateGate>
            <ToastHost />
          </ThemeProvider>
        </SimulatorGuard>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
