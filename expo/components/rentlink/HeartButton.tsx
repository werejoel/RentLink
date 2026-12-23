import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, View } from "react-native";

import { useToast } from "@/components/ui/Toast";
import { useAccount } from "@/lib/account";
import { tick } from "@/lib/haptics";
import { setSaved, useSaved } from "@/lib/saved";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

/** Saves a home at once; signed-out people are taken to sign in first. `onPhoto` sits it on a white disc over a picture. */
export function HeartButton({ id, saved, onPhoto }: { id: string; saved: boolean; onPhoto?: boolean }) {
  const c = useThemeColors();
  const { signedIn } = useAccount();
  const toast = useToast();
  const isSaved = useSaved(id, saved) && signedIn;
  const press = () => {
    if (!signedIn) {
      router.push("/sign-in");
      return;
    }
    tick();
    setSaved(id, !isSaved).catch(() => toast.show({ message: "Couldn't update saved homes. Check your connection." }));
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={isSaved ? "Remove from saved" : "Save this home"}
      accessibilityState={{ selected: isSaved }}
      onPress={press}
      className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-70"
    >
      <View className={onPhoto ? "h-[36px] w-[36px] items-center justify-center rounded-full bg-card" : "items-center justify-center"}>
        <SymbolView
          {...symbolProps(isSaved ? "heart.fill" : "heart")}
          size={onPhoto ? 20 : 26}
          tintColor={isSaved ? c.heart : c.foreground}
        />
      </View>
    </Pressable>
  );
}
