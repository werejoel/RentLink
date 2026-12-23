import { router, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, TextInput, View } from "react-native";

import { CardSkeleton, Chip, LoadError } from "@/components/rentlink/parts";
import { type Property, PropertyCard } from "@/components/rentlink/PropertyCard";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useAccount } from "@/lib/account";
import { listProperties } from "@/lib/api.gen";
import { countExtraFilters, noFilters, setFilters, toSearchInput, useFilters } from "@/lib/filters";
import { propertyTypes, typeLabel } from "@/lib/format";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { useTabInsets } from "@/lib/tab-insets";
import { space, useThemeColors } from "@/lib/theme";

interface Results {
  items: Property[];
  next: number | null;
  phase: "loading" | "ready" | "failed";
  refreshing: boolean;
  loadingMore: boolean;
}

export default function ExploreScreen() {
  const c = useThemeColors();
  const pad = useTabInsets();
  const filters = useFilters();
  const { signedIn } = useAccount();
  const [text, setText] = useState(filters.q);
  const [results, setResults] = useState<Results>({ items: [], next: null, phase: "loading", refreshing: false, loadingMore: false });
  const run = useRef(0);
  const filterKey = JSON.stringify(filters);

  useEffect(() => {
    const timer = setTimeout(() => setFilters({ q: text }), 350);
    return () => clearTimeout(timer);
  }, [text]);

  const load = useCallback(
    async (mode: "fresh" | "pull" | "more", offset = 0) => {
      const id = ++run.current;
      setResults((r) => ({
        ...r,
        phase: mode === "fresh" && r.items.length === 0 ? "loading" : r.phase === "failed" ? "loading" : r.phase,
        refreshing: mode === "pull",
        loadingMore: mode === "more",
      }));
      try {
        const page = await listProperties(toSearchInput(JSON.parse(filterKey), offset));
        if (id !== run.current) return;
        setResults((r) => ({
          items: mode === "more" ? [...r.items, ...page.properties] : page.properties,
          next: page.nextOffset,
          phase: "ready",
          refreshing: false,
          loadingMore: false,
        }));
      } catch {
        if (id !== run.current) return;
        setResults((r) => ({ ...r, phase: r.items.length > 0 && mode !== "fresh" ? "ready" : "failed", items: mode === "fresh" ? [] : r.items, refreshing: false, loadingMore: false }));
      }
    },
    // Signing in or out changes which homes show as saved.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filterKey, signedIn],
  );

  useFocusEffect(
    useCallback(() => {
      void load("fresh");
    }, [load]),
  );

  const extra = countExtraFilters(filters);
  const filtered = extra > 0 || filters.propertyType !== null || filters.q.trim() !== "";

  const header = (
    <View className="gap-item pb-inset">
      <View className="flex-row items-baseline gap-inline">
        <Text className="text-[22px] font-extrabold tracking-tight text-primary">RentLink</Text>
        <Text className="text-[13px] font-semibold uppercase tracking-widest text-muted-foreground">Uganda</Text>
      </View>
      <Text accessibilityRole="header" className="text-[28px] font-extrabold leading-[34px] tracking-tight text-foreground">
        Find a home to rent
      </Text>
      <View className="flex-row items-center gap-stack">
        <View className="min-h-[48px] flex-1 flex-row items-center gap-stack rounded-control bg-input px-inset">
          <SymbolView {...symbolProps("magnifyingglass")} size={18} tintColor={c.mutedForeground} />
          <TextInput
            accessibilityLabel="Search by area or keyword"
            value={text}
            onChangeText={setText}
            placeholder="Area or keyword, e.g. Ntinda"
            placeholderTextColor={c.mutedForeground}
            returnKeyType="search"
            autoCorrect={false}
            className="min-h-[44px] flex-1 text-[17px] text-foreground"
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={extra > 0 ? `Filters, ${extra} on` : "Filters"}
          onPress={() => router.push("/filters")}
          className={`min-h-[48px] min-w-[48px] flex-row items-center justify-center gap-inline rounded-control px-3 active:opacity-80 ${extra > 0 ? "bg-primary" : "bg-secondary"}`}
        >
          <SymbolView {...symbolProps("slider.horizontal.3")} size={20} tintColor={extra > 0 ? c.primaryForeground : c.foreground} />
          {extra > 0 ? <Text className="text-[15px] font-bold text-primary-foreground">{extra}</Text> : null}
        </Pressable>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={{ marginHorizontal: -space.margin }}
        contentContainerStyle={{ paddingHorizontal: space.margin, gap: space.stack }}
      >
        <Chip label="All homes" selected={filters.propertyType === null} onPress={() => setFilters({ propertyType: null })} />
        {propertyTypes.map((type) => (
          <Chip key={type} label={typeLabel(type)} selected={filters.propertyType === type} onPress={() => setFilters({ propertyType: type })} />
        ))}
      </ScrollView>
    </View>
  );

  const empty =
    results.phase === "loading" ? (
      <View className="gap-group">
        <CardSkeleton />
        <CardSkeleton />
      </View>
    ) : results.phase === "failed" ? (
      <LoadError what="homes" onRetry={() => void load("fresh")} />
    ) : (
      <View className="items-center gap-item py-pause">
        <Text className="text-center text-[17px] font-semibold text-foreground">No homes match your search</Text>
        <Text className="text-center text-[15px] text-muted-foreground">
          {filtered ? "Try a nearby area, a higher budget or fewer filters." : "New listings will appear here as landlords add them."}
        </Text>
        {filtered ? (
          <Button
            variant="tinted"
            onPress={() => {
              setText("");
              setFilters(noFilters);
            }}
          >
            Clear search and filters
          </Button>
        ) : null}
      </View>
    );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <FlatList
        data={results.items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <PropertyCard property={item} />}
        ItemSeparatorComponent={() => <View className="h-group" />}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={results.loadingMore ? <ActivityIndicator style={{ marginTop: space.group }} color={c.primary} /> : undefined}
        onEndReachedThreshold={0.6}
        onEndReached={() => {
          if (results.next !== null && !results.loadingMore && results.phase === "ready") void load("more", results.next);
        }}
        refreshControl={<RefreshControl refreshing={results.refreshing} onRefresh={() => void load("pull")} tintColor={c.primary} />}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          ...readable,
          paddingHorizontal: space.margin,
          paddingTop: pad.paddingTop + space.inset,
          paddingBottom: pad.paddingBottom + space.group,
        }}
      />
    </KeyboardAvoidingView>
  );
}
