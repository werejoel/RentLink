import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { formatUgx, groupThousands } from "@/lib/format";
import { cn } from "@/lib/utils";

/** The rent, lettered like a painted gate sign: the one marigold plate every home carries. */
export function PricePlate({ amount, large }: { amount: number; large?: boolean }) {
  return (
    <View
      accessible
      accessibilityLabel={`${formatUgx(amount)} per month`}
      className={cn("flex-row items-baseline self-start bg-plate", large ? "rounded-[10px] px-3 py-1.5" : "rounded-[8px] px-2.5 py-1")}
    >
      <Text className={cn("font-bold text-plate-foreground", large ? "text-[15px]" : "text-[12px]")}>UGX </Text>
      <Text
        className={cn("font-extrabold text-plate-foreground", large ? "text-[28px] leading-[34px]" : "text-[17px] leading-[22px]")}
        style={{ fontVariant: ["tabular-nums"] }}
      >
        {groupThousands(amount)}
      </Text>
      <Text className={cn("font-semibold text-plate-foreground", large ? "text-[15px]" : "text-[12px]")}> /month</Text>
    </View>
  );
}
