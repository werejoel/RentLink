import { SymbolView } from "expo-symbols";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={cn(
        "min-h-[44px] items-center justify-center rounded-full px-4 active:opacity-80",
        selected ? "bg-primary" : "bg-secondary",
      )}
    >
      <Text className={cn("text-[15px]", selected ? "font-semibold text-primary-foreground" : "text-foreground")}>{label}</Text>
    </Pressable>
  );
}

export function Field({
  label,
  error,
  hint,
  ...input
}: { label: string; error?: string | null; hint?: string } & React.ComponentProps<typeof Input>) {
  return (
    <View className="gap-inline">
      <Text className="text-[15px] font-semibold text-foreground">{label}</Text>
      <Input accessibilityLabel={label} {...input} />
      {error ? <Text className="text-[13px] text-destructive">{error}</Text> : null}
      {!error && hint ? <Text className="text-[13px] text-muted-foreground">{hint}</Text> : null}
    </View>
  );
}

export function SectionTitle({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" className="text-[17px] font-bold text-foreground">
      {children}
    </Text>
  );
}

export function ScreenTitle({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" className="text-[34px] font-extrabold leading-[41px] tracking-tight text-foreground">
      {children}
    </Text>
  );
}

/** Shown when a request fails: what failed, in plain words, and a way to run it again. */
export function LoadError({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <View className="items-center gap-item px-margin py-pause">
      <Text className="text-center text-[17px] font-semibold text-foreground">Couldn't load {what}</Text>
      <Text className="text-center text-[15px] text-muted-foreground">Check your internet connection and try again.</Text>
      <Button variant="tinted" onPress={onRetry}>
        Try again
      </Button>
    </View>
  );
}

export function CardSkeleton() {
  return (
    <View className="gap-stack">
      <View className="w-full rounded-card bg-muted" style={{ aspectRatio: 4 / 3 }} />
      <View className="h-[18px] w-3/4 rounded-[6px] bg-muted" />
      <View className="h-[14px] w-1/2 rounded-[6px] bg-muted" />
    </View>
  );
}

export function RowSkeleton() {
  return (
    <View className="flex-row gap-item py-item">
      <View className="h-[64px] w-[64px] rounded-control bg-muted" />
      <View className="flex-1 gap-stack pt-inline">
        <View className="h-[16px] w-3/4 rounded-[6px] bg-muted" />
        <View className="h-[14px] w-full rounded-[6px] bg-muted" />
      </View>
    </View>
  );
}

/** RentLink only introduces people; this reminder appears wherever money could come up. */
export function SafetyNote() {
  const c = useThemeColors();
  return (
    <View className="flex-row gap-item rounded-card bg-secondary p-inset">
      <SymbolView {...symbolProps("shield")} size={22} tintColor={c.primary} />
      <View className="flex-1 gap-inline">
        <Text className="text-[15px] font-semibold text-foreground">Visit before you pay</Text>
        <Text className="text-[15px] leading-[21px] text-muted-foreground">
          See the home in person and confirm the lister has the right to rent it before paying anything or signing. RentLink
          never collects rent or deposits.
        </Text>
      </View>
    </View>
  );
}

export function MenuRow({
  icon,
  label,
  detail,
  destructive,
  onPress,
}: {
  icon: ReactNode;
  label: string;
  detail?: string;
  destructive?: boolean;
  onPress: () => void;
}) {
  const c = useThemeColors();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="min-h-[52px] flex-row items-center gap-item px-inset active:bg-secondary">
      {icon}
      <View className="flex-1 py-stack">
        <Text className={cn("text-[17px]", destructive ? "text-destructive" : "text-foreground")}>{label}</Text>
        {detail ? <Text className="text-[13px] text-muted-foreground">{detail}</Text> : null}
      </View>
      {destructive ? null : <SymbolView {...symbolProps("chevron.right")} size={14} tintColor={c.mutedForeground} />}
    </Pressable>
  );
}
