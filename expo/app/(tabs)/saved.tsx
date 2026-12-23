import { router } from "expo-router";
import { FlatList, RefreshControl, View } from "react-native";

import { EmptyState } from "@/components/native";
import { CardSkeleton, LoadError, ScreenTitle } from "@/components/rentlink/parts";
import { PropertyCard } from "@/components/rentlink/PropertyCard";
import { useAccount } from "@/lib/account";
import { listFavourites } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { useTabInsets } from "@/lib/tab-insets";
import { space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

export default function SavedScreen() {
  const c = useThemeColors();
  const pad = useTabInsets();
  const { signedIn, loading: accountLoading } = useAccount();
  const saved = useLoad(listFavourites, signedIn);
  const items = signedIn ? (saved.data?.properties ?? []) : [];

  const empty = accountLoading || (signedIn && saved.loading) ? (
    <View className="gap-group">
      <CardSkeleton />
      <CardSkeleton />
    </View>
  ) : !signedIn ? (
    <View className="py-pause">
      <EmptyState
        title="Keep the homes you like"
        description="Sign in to save homes and find them again here, with their latest status."
        action={{ label: "Sign in or create account", onPress: () => router.push("/sign-in") }}
      />
    </View>
  ) : saved.failed ? (
    <LoadError what="your saved homes" onRetry={() => void saved.reload()} />
  ) : (
    <View className="py-pause">
      <EmptyState
        title="No saved homes yet"
        description="Tap the heart on a home to keep it here."
        action={{ label: "Browse homes", onPress: () => router.navigate("/") }}
      />
    </View>
  );

  return (
    <FlatList
      className="bg-background"
      data={items}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <PropertyCard property={item} />}
      ItemSeparatorComponent={() => <View className="h-group" />}
      ListHeaderComponent={
        <View className="pb-inset">
          <ScreenTitle>Saved</ScreenTitle>
        </View>
      }
      ListEmptyComponent={empty}
      refreshControl={
        signedIn ? <RefreshControl refreshing={saved.refreshing} onRefresh={() => void saved.reload(true)} tintColor={c.primary} /> : undefined
      }
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        ...readable,
        paddingHorizontal: space.margin,
        paddingTop: pad.paddingTop + space.inset,
        paddingBottom: pad.paddingBottom + space.group,
      }}
    />
  );
}
