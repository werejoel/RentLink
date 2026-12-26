import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { ZoomLink } from "@/components/ui/ZoomLink";
import type { ListPropertiesOutput } from "@/lib/api.gen";
import { formatUgx, photoUrl, typeLabel } from "@/lib/format";
import { symbolProps } from "@/lib/symbols";
import { hairline, radius, useAppColorScheme, useThemeColors } from "@/lib/theme";

import { HeartButton } from "./HeartButton";
import { PricePlate } from "./PricePlate";
import { StatusBadge, Tag } from "./StatusBadge";

export type Property = ListPropertiesOutput["properties"][number];

export function PropertyPhoto({ url, label, rounded = true }: { url: string | null; label: string; rounded?: boolean }) {
  const c = useThemeColors();
  const uri = photoUrl(url);
  const frame = {
    aspectRatio: 4 / 3,
    width: "100%" as const,
    borderRadius: rounded ? radius.card : 0,
    borderWidth: rounded ? hairline : 0,
    borderColor: c.border,
    backgroundColor: c.muted,
  };
  if (!uri) {
    return (
      <View style={frame} className="items-center justify-center" accessibilityLabel="No photo yet">
        <SymbolView {...symbolProps("house")} size={44} tintColor={c.mutedForeground} />
        <Text className="mt-stack text-[13px] text-muted-foreground">No photo yet</Text>
      </View>
    );
  }
  return <Image source={{ uri }} style={frame} contentFit="cover" transition={200} accessibilityLabel={`Photo of ${label}`} />;
}

export function Facts({ bedrooms, bathrooms, type }: { bedrooms: number; bathrooms: number; type: string }) {
  const c = useThemeColors();
  return (
    <View className="flex-row flex-wrap items-center gap-item">
      {bedrooms > 0 ? (
        <View className="flex-row items-center gap-inline" accessible accessibilityLabel={`${bedrooms} bedrooms`}>
          <SymbolView {...symbolProps("bed.double", { android: "bed" })} size={16} tintColor={c.mutedForeground} />
          <Text className="text-[15px] text-foreground">{bedrooms}</Text>
        </View>
      ) : null}
      {bathrooms > 0 ? (
        <View className="flex-row items-center gap-inline" accessible accessibilityLabel={`${bathrooms} bathrooms`}>
          <SymbolView {...symbolProps("bathtub", { android: "bathtub" })} size={16} tintColor={c.mutedForeground} />
          <Text className="text-[15px] text-foreground">{bathrooms}</Text>
        </View>
      ) : null}
      <Text className="text-[15px] text-muted-foreground">{typeLabel(type)}</Text>
    </View>
  );
}

/** One home in a list: its photo with the rent plate on it, then name, place and rooms. */
export function PropertyCard({ property }: { property: Property }) {
  const c = useThemeColors();
  const dark = useAppColorScheme() === "dark";
  return (
    <View
      className="overflow-hidden rounded-card border border-border bg-card"
      style={
        {
          boxShadow: dark ? "0 6px 22px rgba(0,0,0,0.22)" : "0 6px 22px rgba(24,37,56,0.07)",
        } as object
      }
    >
      <ZoomLink
        href={{ pathname: "/property/[id]", params: { id: property.id } }}
        accessibilityLabel={`${property.title}, ${property.area}, ${formatUgx(property.priceUgx)} per month`}
      >
        <View>
          <PropertyPhoto url={property.imageUrl} label={property.title} rounded={false} />
          <View className="absolute bottom-item left-item">
            <PricePlate amount={property.priceUgx} />
          </View>
        </View>
        <View className="gap-inline p-inset">
          <Text className="text-[17px] font-bold leading-[22px] text-foreground">{property.title}</Text>
          <Text className="text-[15px] text-muted-foreground">
            {property.area}, {property.district}
          </Text>
          <View className="flex-row flex-wrap items-center gap-stack pt-inline">
            <Facts bedrooms={property.bedrooms} bathrooms={property.bathrooms} type={property.propertyType} />
            {property.status !== "available" ? <StatusBadge status={property.status} /> : null}
            {property.isVerified ? <Tag>Verified</Tag> : null}
            {property.isSample ? <Tag>Example</Tag> : null}
          </View>
        </View>
      </ZoomLink>
      <View className="absolute right-stack top-stack">
        <HeartButton id={property.id} saved={property.saved} onPhoto />
      </View>
    </View>
  );
}
