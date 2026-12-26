import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Linking, Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HeartButton } from "@/components/rentlink/HeartButton";
import { LoadError, SafetyNote, SectionTitle } from "@/components/rentlink/parts";
import { PricePlate } from "@/components/rentlink/PricePlate";
import { Facts, PropertyPhoto } from "@/components/rentlink/PropertyCard";
import { StatusBadge, Tag } from "@/components/rentlink/StatusBadge";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { ZoomTarget } from "@/components/ui/ZoomLink";
import { useAccount } from "@/lib/account";
import { getProperty } from "@/lib/api.gen";
import { daysAgo } from "@/lib/format";
import { READABLE_WIDTH } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

export default function PropertyScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { signedIn } = useAccount();
  const detail = useLoad(() => getProperty({ id }));
  const home = detail.data;
  const photoWidth = Math.min(width, READABLE_WIDTH);
  const photos = home ? (home.imageUrls.length > 0 ? home.imageUrls : [null]) : [];
  const needSignIn = () => router.push("/sign-in");

  return (
    <View className="flex-1 bg-background">
      <ScrollView contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingBottom: space.group }}>
        <ZoomTarget style={{ width: photoWidth, alignSelf: "center" }}>
          {home ? (
            <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEnabled={photos.length > 1}>
              {photos.map((url, index) => (
                <View key={url ?? index} style={{ width: photoWidth }}>
                  <PropertyPhoto url={url} label={home.title} rounded={false} />
                </View>
              ))}
            </ScrollView>
          ) : (
            <View className="w-full bg-muted" style={{ aspectRatio: 4 / 3 }} />
          )}
        </ZoomTarget>

        {detail.failed ? (
          <LoadError what="this home" onRetry={() => void detail.reload()} />
        ) : !home ? (
          <View className="gap-item px-margin pt-inset">
            <View className="h-[40px] w-1/2 rounded-control bg-muted" />
            <View className="h-[24px] w-5/6 rounded-[6px] bg-muted" />
            <View className="h-[16px] w-1/2 rounded-[6px] bg-muted" />
            <View className="h-[120px] w-full rounded-card bg-muted" />
          </View>
        ) : (
          <View className="gap-group px-margin pt-inset" style={{ width: "100%", maxWidth: READABLE_WIDTH, alignSelf: "center" }}>
            <View className="gap-item">
              <PricePlate amount={home.priceUgx} large />
              <Text accessibilityRole="header" className="text-[22px] font-bold leading-[28px] text-foreground">
                {home.title}
              </Text>
              <View className="flex-row items-center gap-inline">
                <SymbolView {...symbolProps("mappin")} size={16} tintColor={c.primary} />
                <Text className="flex-1 text-[15px] text-muted-foreground">
                  {[home.isUnlocked ? home.address : "", home.area, home.district].filter(Boolean).join(", ")}
                </Text>
              </View>
              <View className="flex-row flex-wrap items-center gap-stack">
                <Facts bedrooms={home.bedrooms} bathrooms={home.bathrooms} type={home.propertyType} />
                <StatusBadge status={home.status} />
                {home.isVerified ? <Tag>Verified</Tag> : null}
              </View>
              {home.isSample ? (
                <Text className="text-[13px] text-muted-foreground">
                  Example listing, shown so you can try the app. Its phone number is not real.
                </Text>
              ) : !home.isVerified ? (
                <Text className="text-[13px] text-muted-foreground">Details are supplied by the lister and not verified by RentLink.</Text>
              ) : null}
            </View>

            {home.isOwner && home.reviewNote ? (
              <View className="gap-inline rounded-card bg-secondary p-inset">
                <Text className="text-[15px] font-semibold text-foreground">Note from the reviewer</Text>
                <Text className="text-[15px] leading-[21px] text-foreground">{home.reviewNote}</Text>
              </View>
            ) : null}

            {home.description ? (
              <View className="gap-stack">
                <SectionTitle>About this home</SectionTitle>
                <Text className="text-[17px] leading-[24px] text-foreground">{home.description}</Text>
              </View>
            ) : null}

            {!home.isUnlocked ? (
              <View className="gap-stack rounded-card bg-secondary p-inset">
                <Text className="text-[17px] font-semibold text-foreground">Unlock this rental</Text>
                <Text className="text-[15px] leading-[21px] text-foreground">
                  Get the full description, amenities, exact location, and landlord contact with a 7-day subscription for UGX 12,000.
                </Text>
                <Button variant="tinted" onPress={() => (signedIn ? router.push("/subscribe") : needSignIn())}>
                  {signedIn ? "Subscribe with mobile money" : "Sign in to subscribe"}
                </Button>
              </View>
            ) : null}

            {home.amenities.length > 0 ? (
              <View className="gap-stack">
                <SectionTitle>What it has</SectionTitle>
                <View className="flex-row flex-wrap gap-stack">
                  {home.amenities.map((amenity) => (
                    <View key={amenity} className="flex-row items-center gap-inline rounded-full bg-secondary px-3 py-1.5">
                      <SymbolView {...symbolProps("checkmark")} size={13} tintColor={c.primary} />
                      <Text className="text-[15px] text-foreground">{amenity}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            <View className="gap-stack">
              <SectionTitle>Contact</SectionTitle>
              {!home.isUnlocked ? (
                <Text className="text-[15px] text-muted-foreground">Subscribe to view the landlord's contact details.</Text>
              ) : !signedIn ? (
                <Button variant="tinted" onPress={needSignIn}>
                  Sign in to see the phone number
                </Button>
              ) : home.contactPhone ? (
                <Button variant="tinted" onPress={() => void Linking.openURL(`tel:${(home.contactPhone ?? "").replace(/\s/g, "")}`)}>
                  {`Call ${home.contactPhone}`}
                </Button>
              ) : (
                <Text className="text-[15px] text-muted-foreground">The lister prefers to be contacted by enquiry.</Text>
              )}
              <Text className="text-[13px] text-muted-foreground">Listed {daysAgo(home.createdAt).toLowerCase()}</Text>
            </View>

            <SafetyNote />

            {!home.isOwner ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => (signedIn ? router.push({ pathname: "/report/[id]", params: { id: home.id } }) : needSignIn())}
                className="min-h-[44px] flex-row items-center gap-stack active:opacity-70"
              >
                <SymbolView {...symbolProps("flag")} size={18} tintColor={c.mutedForeground} />
                <Text className="text-[15px] text-muted-foreground">Report this listing</Text>
              </Pressable>
            ) : null}
          </View>
        )}
      </ScrollView>

      {home ? (
        <View
          className="flex-row items-center gap-stack bg-background px-margin pt-item"
          style={{ paddingBottom: Math.max(insets.bottom, space.item) }}
        >
          {home.isOwner ? (
            <Button className="min-h-[52px] flex-1" onPress={() => router.push({ pathname: "/listing-form", params: { id: home.id } })}>
              Edit listing
            </Button>
          ) : (
            <>
              <HeartButton id={home.id} saved={home.saved} />
              {home.status === "available" ? (
                <Button
                  className="min-h-[52px] flex-1"
                  onPress={() => (signedIn ? router.push({ pathname: "/enquire/[id]", params: { id: home.id, title: home.title } }) : needSignIn())}
                >
                  Enquire or ask for a viewing
                </Button>
              ) : (
                <Text className="flex-1 text-[15px] text-muted-foreground">This home is not available right now.</Text>
              )}
            </>
          )}
        </View>
      ) : null}
    </View>
  );
}
