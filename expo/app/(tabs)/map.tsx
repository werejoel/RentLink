import { Image } from "expo-image";
import { Link, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useMemo, useRef, useState } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";

import { Chip, LoadError, SectionTitle } from "@/components/rentlink/parts";
import { PropertyCard } from "@/components/rentlink/PropertyCard";
import { Text } from "@/components/ui/Text";
import { listMapProperties, type ListMapPropertiesOutput } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { useTabInsets } from "@/lib/tab-insets";
import { space, useThemeColors } from "@/lib/theme";

const TILE_SIZE = 256;
const ZOOM = 6;
const MAP_HEIGHT = 320;
const MAP_CENTER = { latitude: 0.9, longitude: 32.5 };

const districtCenters: Record<string, { latitude: number; longitude: number }> = {
  kampala: { latitude: 0.3136, longitude: 32.5811 },
  wakiso: { latitude: 0.4044, longitude: 32.4594 },
  mukono: { latitude: 0.3535, longitude: 32.7553 },
  mbarara: { latitude: -0.607, longitude: 30.654 },
  jinja: { latitude: 0.4479, longitude: 33.2026 },
  gulu: { latitude: 2.7746, longitude: 32.2989 },
  mbale: { latitude: 1.0784, longitude: 34.181 },
  masaka: { latitude: -0.34, longitude: 31.74 },
  hoima: { latitude: 1.433, longitude: 31.343 },
  lira: { latitude: 2.2499, longitude: 32.8998 },
  kabale: { latitude: -1.249, longitude: 29.989 },
  arua: { latitude: 3.02, longitude: 30.91 },
  soroti: { latitude: 1.714, longitude: 33.611 },
  tororo: { latitude: 0.693, longitude: 34.183 },
  iganga: { latitude: 0.609, longitude: 33.468 },
  kasese: { latitude: 0.183, longitude: 30.09 },
  bushenyi: { latitude: -0.54, longitude: 30.19 },
  "fort portal": { latitude: 0.671, longitude: 30.275 },
  entebbe: { latitude: 0.0512, longitude: 32.4637 },
};

type MapProperty = ListMapPropertiesOutput["properties"][number];

interface AreaGroup {
  district: string;
  count: number;
}

interface MapPin {
  key: string;
  districts: string[];
  count: number;
  x: number;
  y: number;
}

function worldPoint(latitude: number, longitude: number): { x: number; y: number } {
  const scale = TILE_SIZE * 2 ** ZOOM;
  const latitudeRadians = (Math.max(-85, Math.min(85, latitude)) * Math.PI) / 180;
  return {
    x: ((longitude + 180) / 360) * scale,
    y: ((1 - Math.log(Math.tan(latitudeRadians) + 1 / Math.cos(latitudeRadians)) / Math.PI) / 2) * scale,
  };
}

function groupByDistrict(properties: MapProperty[]): AreaGroup[] {
  const counts = new Map<string, number>();
  for (const property of properties) {
    counts.set(property.district, (counts.get(property.district) ?? 0) + 1);
  }
  return [...counts].map(([district, count]) => ({ district, count })).sort((a, b) => a.district.localeCompare(b.district));
}

function googleMapsSearchUrl(property: MapProperty): string {
  const query =
    property.latitude !== null && property.longitude !== null
      ? `${property.latitude},${property.longitude}`
      : [property.address.trim(), property.area, property.district, "Uganda"].filter(Boolean).join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function makePins(properties: MapProperty[], width: number): MapPin[] {
  if (width <= 0) return [];
  const center = worldPoint(MAP_CENTER.latitude, MAP_CENTER.longitude);
  const originX = center.x - width / 2;
  const originY = center.y - MAP_HEIGHT / 2;
  const pins: MapPin[] = [];

  for (const property of properties) {
    const district = property.district;
    const location =
      property.latitude !== null && property.longitude !== null
        ? { latitude: property.latitude, longitude: property.longitude }
        : districtCenters[district.trim().toLowerCase()];
    if (!location) continue;
    const point = worldPoint(location.latitude, location.longitude);
    const x = point.x - originX;
    const y = point.y - originY;
    if (x < 18 || x > width - 18 || y < 18 || y > MAP_HEIGHT - 18) continue;

    const cluster = pins.find((pin) => Math.hypot(pin.x - x, pin.y - y) < 38);
    if (cluster) {
      const combinedCount = cluster.count + 1;
      cluster.x = (cluster.x * cluster.count + x) / combinedCount;
      cluster.y = (cluster.y * cluster.count + y) / combinedCount;
      cluster.count = combinedCount;
      if (!cluster.districts.includes(district)) cluster.districts.push(district);
    } else {
      pins.push({ key: property.id, districts: [district], count: 1, x, y });
    }
  }

  return pins;
}

function DistrictMap({
  properties,
  selectedDistricts,
  onSelect,
}: {
  properties: MapProperty[];
  selectedDistricts: string[] | null;
  onSelect: (districts: string[]) => void;
}) {
  const colors = useThemeColors();
  const [width, setWidth] = useState(0);
  const center = worldPoint(MAP_CENTER.latitude, MAP_CENTER.longitude);
  const originX = center.x - width / 2;
  const originY = center.y - MAP_HEIGHT / 2;
  const firstTileX = Math.floor(originX / TILE_SIZE);
  const lastTileX = Math.floor((originX + width) / TILE_SIZE);
  const firstTileY = Math.floor(originY / TILE_SIZE);
  const lastTileY = Math.floor((originY + MAP_HEIGHT) / TILE_SIZE);
  const worldTiles = 2 ** ZOOM;
  const tiles = [];

  for (let x = firstTileX; x <= lastTileX; x++) {
    for (let y = firstTileY; y <= lastTileY; y++) {
      if (x < 0 || y < 0 || x >= worldTiles || y >= worldTiles) continue;
      tiles.push({
        key: `${x}-${y}`,
        url: `https://tile.openstreetmap.org/${ZOOM}/${x}/${y}.png`,
        left: x * TILE_SIZE - originX,
        top: y * TILE_SIZE - originY,
      });
    }
  }

  const pins = makePins(properties, width);

  return (
    <View
      accessibilityLabel="Map with approximate listing locations by district"
      onLayout={(event) => {
        const nextWidth = Math.round(event.nativeEvent.layout.width);
        setWidth((current) => (current === nextWidth ? current : nextWidth));
      }}
      style={{ height: MAP_HEIGHT, overflow: "hidden", backgroundColor: colors.secondary }}
    >
      {tiles.map((tile) => (
        <Image
          key={tile.key}
          source={{ uri: tile.url }}
          cachePolicy="memory-disk"
          contentFit="fill"
          style={{ position: "absolute", left: tile.left, top: tile.top, width: TILE_SIZE, height: TILE_SIZE }}
          accessibilityLabel="OpenStreetMap map tile"
        />
      ))}
      {pins.map((pin) => {
        const selected = selectedDistricts !== null && pin.districts.every((district) => selectedDistricts.includes(district));
        return (
          <Pressable
            key={pin.key}
            accessibilityLabel={`${pin.districts.join(", ")}: ${pin.count} homes, approximate district location`}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onSelect(pin.districts)}
            style={{
              position: "absolute",
              left: pin.x - 19,
              top: pin.y - 19,
              width: 38,
              height: 38,
              borderRadius: 19,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: selected ? colors.foreground : colors.primary,
              borderColor: colors.card,
              borderWidth: 3,
              boxShadow: "0 2px 8px rgba(24,37,56,0.28)",
            } as object}
          >
            <Text style={{ color: selected ? colors.card : colors.primaryForeground, fontSize: 12, fontWeight: "800" }}>
              {pin.count}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function MapScreen() {
  const colors = useThemeColors();
  const insets = useTabInsets();
  const [properties, setProperties] = useState<MapProperty[]>([]);
  const [phase, setPhase] = useState<"loading" | "ready" | "failed">("loading");
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDistricts, setSelectedDistricts] = useState<string[] | null>(null);
  const requestId = useRef(0);
  const hasProperties = useRef(false);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setPhase((current) => (hasProperties.current ? current : "loading"));
    setRefreshing(hasProperties.current);
    try {
      const allProperties: MapProperty[] = [];
      let offset = 0;
      let nextOffset: number | null = 0;
      while (nextOffset !== null) {
        const page = await listMapProperties({ offset });
        if (id !== requestId.current) return;
        allProperties.push(...page.properties);
        nextOffset = page.nextOffset;
        if (nextOffset !== null) {
          if (nextOffset <= offset) throw new Error("Map listings pagination did not advance.");
          offset = nextOffset;
        }
      }
      setProperties(allProperties);
      hasProperties.current = allProperties.length > 0;
      setPhase("ready");
    } catch {
      if (id !== requestId.current) return;
      setPhase("failed");
    } finally {
      if (id === requestId.current) setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
      return () => {
        requestId.current += 1;
      };
    }, [load]),
  );

  const areas = useMemo(() => groupByDistrict(properties), [properties]);
  const visibleProperties =
    selectedDistricts === null ? properties : properties.filter((property) => selectedDistricts.includes(property.district));

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load()} tintColor={colors.primary} />}
      contentContainerStyle={{
        ...readable,
        paddingHorizontal: space.margin,
        paddingTop: insets.paddingTop + space.inset,
        paddingBottom: insets.paddingBottom + space.group,
      }}
    >
      <View className="gap-stack">
        <Text accessibilityRole="header" className="text-[30px] font-extrabold tracking-tight text-foreground">
          Map
        </Text>
        <Text className="text-[15px] leading-[22px] text-muted-foreground">
          Explore available rentals by district.
        </Text>
      </View>

      <View className="mt-group gap-item">
        <View className="flex-row items-center justify-between">
          <SectionTitle>Available homes</SectionTitle>
          <Text className="text-[13px] font-semibold text-muted-foreground">{properties.length} recent</Text>
        </View>
        <View className="overflow-hidden rounded-card border border-border bg-card">
          <DistrictMap
            properties={properties}
            selectedDistricts={selectedDistricts}
            onSelect={(districts) => setSelectedDistricts(districts)}
          />
          <View className="flex-row items-start gap-stack px-inset py-item">
            <SymbolView {...symbolProps("mappin.and.ellipse")} size={20} tintColor={colors.primary} />
            <View className="flex-1 gap-inline">
              <Text className="text-[14px] font-semibold text-foreground">Approximate district locations</Text>
              <Text className="text-[12px] leading-[17px] text-muted-foreground">
                Pins use exact coordinates when provided, otherwise an approximate district center. Addresses come from
                each public listing. Map tiles © OpenStreetMap contributors.
              </Text>
            </View>
          </View>
        </View>
      </View>

      <View className="mt-group gap-item">
        <SectionTitle>Browse by district</SectionTitle>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.stack }}>
          <Chip label="All districts" selected={selectedDistricts === null} onPress={() => setSelectedDistricts(null)} />
          {areas.map((area) => (
            <Chip
              key={area.district}
              label={`${area.district} · ${area.count}`}
              selected={selectedDistricts?.length === 1 && selectedDistricts[0] === area.district}
              onPress={() =>
                setSelectedDistricts((current) =>
                  current?.length === 1 && current[0] === area.district ? null : [area.district],
                )
              }
            />
          ))}
        </ScrollView>
      </View>

      <View className="mt-group gap-group">
        <SectionTitle>
          {selectedDistricts === null ? "Recent homes" : `Homes in ${selectedDistricts.join(", ")}`}
        </SectionTitle>
        {phase === "loading" && properties.length === 0 ? (
          <Text className="text-[15px] text-muted-foreground">Loading homes…</Text>
        ) : phase === "failed" && properties.length === 0 ? (
          <LoadError what="map homes" onRetry={() => void load()} />
        ) : (
          <>
            {phase === "failed" ? <LoadError what="map homes" onRetry={() => void load()} /> : null}
            {visibleProperties.length > 0 ? (
              visibleProperties.map((property) => (
                <View key={property.id} className="mb-group gap-stack">
                  <PropertyCard property={property} />
                  <View className="flex-row items-start gap-stack px-item">
                    <SymbolView {...symbolProps("mappin")} size={17} tintColor={colors.primary} />
                    <View className="flex-1 gap-inline">
                      <Text className="text-[14px] font-semibold text-foreground">
                        {property.address.trim() || `${property.area}, ${property.district}`}
                      </Text>
                      {property.address.trim() ? (
                        <Text className="text-[13px] text-muted-foreground">
                          {property.area}, {property.district}
                        </Text>
                      ) : null}
                      {property.isLocationUnlocked ? (
                        <View className="mt-inline flex-row items-center gap-inline self-start">
                          <SymbolView {...symbolProps("map")} size={15} tintColor={colors.primary} />
                          <Link
                            href={googleMapsSearchUrl(property)}
                            target="_blank"
                            accessibilityRole="link"
                            accessibilityLabel={`Open ${property.address.trim() || `${property.area}, ${property.district}`} in Google Maps`}
                            className="text-[13px] font-semibold text-primary"
                          >
                            Open in Google Maps
                          </Link>
                        </View>
                      ) : (
                        <Link href="/subscribe" className="mt-inline self-start text-[13px] font-semibold text-primary">
                          Subscribe to view exact location
                        </Link>
                      )}
                    </View>
                  </View>
                </View>
              ))
            ) : (
              <Text className="text-[15px] text-muted-foreground">No homes in this district yet.</Text>
            )}
          </>
        )}
      </View>
    </ScrollView>
  );
}
