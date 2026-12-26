import { Image } from "expo-image";
import { router, usePathname } from "expo-router";
import { FlatList, Pressable, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState, HeaderActions } from "@/components/native";
import { LoadError, RowSkeleton } from "@/components/rentlink/parts";
import { StatusBadge } from "@/components/rentlink/StatusBadge";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useAccount } from "@/lib/account";
import { listMyListings } from "@/lib/api.gen";
import { formatUgx, photoUrl } from "@/lib/format";
import { readable } from "@/lib/layout";
import { useTabInsets } from "@/lib/tab-insets";
import { hairline, space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

export default function MyListingsScreen() {
  const { signedIn, canList, isAdmin } = useAccount();
  const pathname = usePathname();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const tabInsets = useTabInsets();

  if (!signedIn) {
    return (
      <View className="flex-1 bg-background px-margin" style={{ paddingTop: insets.top + space.inset, paddingBottom: tabInsets.paddingBottom }}>
        <Text accessibilityRole="header" className="text-[30px] font-extrabold tracking-tight text-foreground">
          My Listings
        </Text>
        <Text className="mt-item text-[15px] leading-[22px] text-muted-foreground">
          Sign in with a landlord or agent account to create and manage property listings.
        </Text>
        <Button className="mt-group" onPress={() => router.push("/sign-in")}>
          Sign in or create account
        </Button>
      </View>
    );
  }

  if (!canList && !isAdmin) {
    return (
      <View className="flex-1 bg-background px-margin" style={{ paddingTop: insets.top + space.inset, paddingBottom: tabInsets.paddingBottom }}>
        <Text accessibilityRole="header" className="text-[30px] font-extrabold tracking-tight text-foreground">
          My Listings
        </Text>
        <Text className="mt-item text-[15px] leading-[22px] text-muted-foreground">
          Listing tools are available to landlord and agent accounts.
        </Text>
        <Button className="mt-group" variant="tinted" onPress={() => router.navigate("/")}>
          Explore homes
        </Button>
      </View>
    );
  }

  return <MyListingsContent bottomPadding={pathname === "/my-properties" ? tabInsets.paddingBottom : insets.bottom} />;
}

function MyListingsContent({ bottomPadding }: { bottomPadding: number }) {
  const c = useThemeColors();
  const listings = useLoad(listMyListings);
  const add = () => router.push("/listing-form");

  const empty = listings.loading ? (
    <View>
      <RowSkeleton />
      <RowSkeleton />
    </View>
  ) : listings.failed ? (
    <LoadError what="your listings" onRetry={() => void listings.reload()} />
  ) : (
    <View className="py-pause">
      <EmptyState
        title="No listings yet"
        description="Add your first property. A RentLink reviewer checks it before tenants can see it."
        action={{ label: "Add a listing", onPress: add }}
      />
    </View>
  );

  return (
    <>
      <HeaderActions actions={[{ icon: "plus", label: "Add a listing", onPress: add }]} tint={c.primary} />
      <FlatList
        className="bg-background"
        data={listings.data?.properties ?? []}
        keyExtractor={(item) => item.id}
        ItemSeparatorComponent={() => <View className="h-hairline bg-border" />}
        ListHeaderComponent={
          <View className="gap-stack pb-item pt-inset">
            <Text accessibilityRole="header" className="text-[30px] font-extrabold tracking-tight text-foreground">
              My Listings
            </Text>
            <Text className="text-[15px] text-muted-foreground">Manage your rental properties and their availability.</Text>
          </View>
        }
        ListEmptyComponent={empty}
        refreshControl={<RefreshControl refreshing={listings.refreshing} onRefresh={() => void listings.reload(true)} tintColor={c.primary} />}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingBottom: bottomPadding + space.group }}
        renderItem={({ item }) => {
          const uri = photoUrl(item.imageUrl);
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Edit ${item.title}`}
              onPress={() => router.push({ pathname: "/listing-form", params: { id: item.id } })}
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
                  {item.area} · {formatUgx(item.priceUgx)}
                </Text>
                <StatusBadge status={item.status} />
                {item.reviewNote ? <Text className="text-[13px] text-muted-foreground">Reviewer: {item.reviewNote}</Text> : null}
              </View>
            </Pressable>
          );
        }}
      />
    </>
  );
}
