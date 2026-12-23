import { router } from "expo-router";
import { Platform } from "react-native";

import { HeaderActions } from "@/components/native";

/** A sheet's Close button on iPhone; Android and Quick view already draw a back arrow in the bar. */
export function CloseButton() {
  if (Platform.OS !== "ios") return null;
  return <HeaderActions actions={[{ icon: "xmark", label: "Close", onPress: () => router.back() }]} />;
}
