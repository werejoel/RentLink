import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { readable } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";

/** A scrolling screen with fields: the keyboard never covers what is being typed, and taps on buttons land first time. */
export function FormScreen({ children, gap = space.inset }: { children: ReactNode; gap?: number }) {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          ...readable,
          paddingHorizontal: space.margin,
          paddingTop: space.inset,
          paddingBottom: insets.bottom + space.group,
          gap,
        }}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
