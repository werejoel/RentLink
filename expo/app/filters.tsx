import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { HeaderActions, SegmentedControl } from "@/components/native";
import { FormScreen } from "@/components/rentlink/FormScreen";
import { Chip, Field, SectionTitle } from "@/components/rentlink/parts";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { type Filters, setFilters, useFilters } from "@/lib/filters";
import { groupThousands, parseUgx } from "@/lib/format";
import { space } from "@/lib/theme";

const districts = ["Kampala", "Wakiso", "Mukono", "Jinja"];
const bedroomChoices = [1, 2, 3, 4];

export default function FiltersScreen() {
  const saved = useFilters();
  const [district, setDistrict] = useState(saved.district);
  const [minText, setMinText] = useState(saved.minPrice ? groupThousands(saved.minPrice) : "");
  const [maxText, setMaxText] = useState(saved.maxPrice ? groupThousands(saved.maxPrice) : "");
  const [minBedrooms, setMinBedrooms] = useState(saved.minBedrooms);
  const [sort, setSort] = useState<Filters["sort"]>(saved.sort);
  const [error, setError] = useState<string | null>(null);

  const apply = () => {
    const minPrice = minText.trim() ? parseUgx(minText) : null;
    const maxPrice = maxText.trim() ? parseUgx(maxText) : null;
    if ((minText.trim() && minPrice === null) || (maxText.trim() && maxPrice === null)) {
      setError("Enter rent as an amount in shillings, like 800,000.");
      return;
    }
    if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
      setError("The lowest rent is higher than the highest rent.");
      return;
    }
    setFilters({ district, minPrice, maxPrice, minBedrooms, sort });
    router.back();
  };

  const clear = () => {
    setDistrict(null);
    setMinText("");
    setMaxText("");
    setMinBedrooms(null);
    setSort("newest");
    setError(null);
  };

  return (
    <FormScreen gap={space.group}>
      <HeaderActions actions={[{ icon: "xmark", label: "Close", onPress: () => router.back() }]} />
      <View className="gap-item">
        <SectionTitle>District</SectionTitle>
        <View className="flex-row flex-wrap gap-stack">
          <Chip label="Anywhere" selected={district === null} onPress={() => setDistrict(null)} />
          {districts.map((name) => (
            <Chip key={name} label={name} selected={district === name} onPress={() => setDistrict(name)} />
          ))}
        </View>
      </View>
      <View className="gap-item">
        <SectionTitle>Rent per month (UGX)</SectionTitle>
        <View className="flex-row gap-item">
          <View className="flex-1">
            <Field label="From" value={minText} onChangeText={setMinText} keyboardType="numbers-and-punctuation" placeholder="No minimum" />
          </View>
          <View className="flex-1">
            <Field label="Up to" value={maxText} onChangeText={setMaxText} keyboardType="numbers-and-punctuation" placeholder="No maximum" />
          </View>
        </View>
        {error ? <Text className="text-[15px] text-destructive">{error}</Text> : null}
      </View>
      <View className="gap-item">
        <SectionTitle>Bedrooms</SectionTitle>
        <View className="flex-row flex-wrap gap-stack">
          <Chip label="Any" selected={minBedrooms === null} onPress={() => setMinBedrooms(null)} />
          {bedroomChoices.map((count) => (
            <Chip key={count} label={`${count}+`} selected={minBedrooms === count} onPress={() => setMinBedrooms(count)} />
          ))}
        </View>
      </View>
      <View className="gap-item">
        <SectionTitle>Sort by</SectionTitle>
        <SegmentedControl
          options={[
            { label: "Newest", value: "newest" },
            { label: "Lowest rent", value: "price_asc" },
            { label: "Highest rent", value: "price_desc" },
          ]}
          value={sort}
          onChange={setSort}
        />
      </View>
      <View className="gap-stack">
        <Button onPress={apply}>Show homes</Button>
        <Button variant="ghost" onPress={clear}>
          Clear all
        </Button>
      </View>
    </FormScreen>
  );
}
