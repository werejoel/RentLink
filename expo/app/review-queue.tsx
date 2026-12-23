import { Image } from "expo-image";
import { router } from "expo-router";
import { FlatList, Pressable, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState } from "@/components/native";
import { LoadError, RowSkeleton } from "@/components/rentlink/parts";
import { Text } from "@/components/ui/Text";
import { listReviewQueue } from "@/lib/api.gen";
import { daysAgo, formatUgx, photoUrl, typeLabel } from "@/lib/format";
import { readable } from "@/lib/layout";
import { hairline, space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

export default function ReviewQueueScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const queue = useLoad(listReviewQueue);
  const reports = queue.data?.openReports ?? 0;

  const empty = queue.loading ? (
    <View>
      <RowSkeleton />
      <RowSkeleton />
    </View>
  ) : queue.failed ? (
    <LoadError what="the review queue" onRetry={() => void queue.reload()} />
  ) : (
    <View className="py-pause">
      <EmptyState title="Nothing to review" description="New listings from landlords and agents will wait here for a decision." />
    </View>
  );

  return (
    <FlatList
      className="bg-background"
      data={queue.data?.properties ?? []}
      keyExtractor={(item) => item.id}
      ItemSeparatorComponent={() => <View className="h-hairline bg-border" />}
      ListHeaderComponent={
        reports > 0 ? (
          <Text className="pb-item text-[15px] text-muted-foreground">
            {reports} {reports === 1 ? "listing report is" : "listing reports are"} waiting for a reviewer.
          </Text>
        ) : undefined
      }
      ListEmptyComponent={empty}
      refreshControl={<RefreshControl refreshing={queue.refreshing} onRefresh={() => void queue.reload(true)} tintColor={c.primary} />}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingBottom: insets.bottom + space.group }}
      renderItem={({ item }) => {
        const uri = photoUrl(item.imageUrl);
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Review ${item.title}`}
            onPress={() => router.push({ pathname: "/moderate/[id]", params: { id: item.id, title: item.title } })}
            className="flex-row gap-item py-item active:opacity-70"
          >
            {uri ? (
              <Image source={{ uri }} style={{ width: 72, height: 72, borderRadius: 12, borderWidth: hairline, borderColor: c.border }} contentFit="cover" />
            ) : (
              <View className="h-[72px] w-[72px] rounded-control bg-muted" />
            )}
            <View className="flex-1 gap-inline">
              <Text className="text-[17px] font-semibold leading-[22px] text-foreground">{item.title}</Text>
              <Text className="text-[15px] text-muted-foreground">
                {typeLabel(item.propertyType)} in {item.area}, {item.district}
              </Text>
              <Text className="text-[15px] text-foreground">{formatUgx(item.priceUgx)} per month</Text>
              <Text className="text-[13px] text-muted-foreground">Submitted {daysAgo(item.createdAt).toLowerCase()}</Text>
            </View>
          </Pressable>
        );
      }}
    />
  );
}
