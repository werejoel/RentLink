import { Platform, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { WEB_SIDEBAR_BREAKPOINT } from "@/lib/layout";

/** Padding for a tab screen's scroll content: iOS insets it natively, Android and Quick view need the status bar. */
export function useTabInsets(): { paddingTop: number; paddingBottom: number } {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const clearance = useTabBarClearance();
  const desktopWeb = Platform.OS === "web" && width >= WEB_SIDEBAR_BREAKPOINT;
  return {
    paddingTop: Platform.OS === "ios" ? 0 : insets.top,
    paddingBottom: desktopWeb ? insets.bottom : clearance,
  };
}
