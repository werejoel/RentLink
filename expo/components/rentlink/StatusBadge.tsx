import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { statusLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

const tone: Record<string, string> = {
  available: "bg-primary",
  reserved: "bg-plate",
  under_review: "bg-plate",
};
const ink: Record<string, string> = {
  available: "text-primary-foreground",
  reserved: "text-plate-foreground",
  under_review: "text-plate-foreground",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <View className={cn("self-start rounded-full px-2.5 py-1", tone[status] ?? "bg-secondary")}>
      <Text className={cn("text-[12px] font-semibold", ink[status] ?? "text-foreground")}>{statusLabel(status)}</Text>
    </View>
  );
}

export function Tag({ children }: { children: string }) {
  return (
    <View className="self-start rounded-full bg-secondary px-2.5 py-1">
      <Text className="text-[12px] font-semibold text-foreground">{children}</Text>
    </View>
  );
}
