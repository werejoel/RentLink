import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import { FlatList, Linking, Pressable, RefreshControl, View } from "react-native";

import { EmptyState, SegmentedControl } from "@/components/native";
import { LoadError, RowSkeleton, ScreenTitle } from "@/components/rentlink/parts";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { useAccount } from "@/lib/account";
import { listMyEnquiries, type ListMyEnquiriesOutput, listReceivedEnquiries, updateEnquiryStatus } from "@/lib/api.gen";
import { daysAgo, enquiryLabel, photoUrl } from "@/lib/format";
import { readable } from "@/lib/layout";
import { useTabInsets } from "@/lib/tab-insets";
import { hairline, space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

type Enquiry = ListMyEnquiriesOutput["enquiries"][number];

function viewingText(iso: string): string {
  return new Date(iso).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

function EnquiryRow({ enquiry, received, onStatus }: { enquiry: Enquiry; received: boolean; onStatus: (status: "responded" | "closed") => void }) {
  const c = useThemeColors();
  const uri = photoUrl(enquiry.imageUrl);
  const phone = enquiry.contactPhone;
  return (
    <View className="gap-stack py-item">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${enquiry.propertyTitle}, ${enquiryLabel(enquiry.status)}`}
        onPress={() => router.push({ pathname: "/property/[id]", params: { id: enquiry.propertyId } })}
        className="flex-row gap-item active:opacity-70"
      >
        {uri ? (
          <Image source={{ uri }} style={{ width: 64, height: 64, borderRadius: 12, borderWidth: hairline, borderColor: c.border }} contentFit="cover" />
        ) : (
          <View className="h-[64px] w-[64px] rounded-control bg-muted" />
        )}
        <View className="flex-1 gap-inline">
          <Text className="text-[17px] font-semibold leading-[22px] text-foreground">{enquiry.propertyTitle}</Text>
          <Text className="text-[13px] text-muted-foreground">
            {enquiryLabel(enquiry.status)} · {daysAgo(enquiry.createdAt)}
          </Text>
        </View>
      </Pressable>
      {received ? <Text className="text-[15px] font-semibold text-foreground">From {enquiry.contactName || "a tenant"}</Text> : null}
      <Text className="text-[15px] leading-[21px] text-foreground">{enquiry.message}</Text>
      {enquiry.preferredViewingAt ? (
        <Text className="text-[15px] text-muted-foreground">Viewing requested: {viewingText(enquiry.preferredViewingAt)}</Text>
      ) : null}
      {received ? (
        <View className="flex-row flex-wrap gap-stack pt-inline">
          {phone ? (
            <Button variant="tinted" onPress={() => void Linking.openURL(`tel:${phone.replace(/\s/g, "")}`)}>
              {`Call ${phone}`}
            </Button>
          ) : null}
          {enquiry.status === "new" ? (
            <Button variant="tinted" onPress={() => onStatus("responded")}>
              Mark responded
            </Button>
          ) : null}
          {enquiry.status !== "closed" ? (
            <Button variant="ghost" onPress={() => onStatus("closed")}>
              Close
            </Button>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export default function EnquiriesScreen() {
  const c = useThemeColors();
  const pad = useTabInsets();
  const toast = useToast();
  const { signedIn, canList, loading: accountLoading } = useAccount();
  const [box, setBox] = useState<"sent" | "received">("sent");
  const received = canList && box === "received";
  const sent = useLoad(listMyEnquiries, signedIn);
  const inbox = useLoad(listReceivedEnquiries, signedIn && canList);
  const active = received ? inbox : sent;
  const items = signedIn ? (active.data?.enquiries ?? []) : [];

  const setStatus = (enquiry: Enquiry, status: "responded" | "closed") => {
    const before = inbox.data;
    if (!before) return;
    inbox.setData({ enquiries: before.enquiries.map((e) => (e.id === enquiry.id ? { ...e, status } : e)) });
    updateEnquiryStatus({ id: enquiry.id, status }).catch(() => {
      inbox.setData(before);
      toast.show({ message: "Couldn't update the enquiry. Try again." });
    });
  };

  const empty = accountLoading || (signedIn && active.loading) ? (
    <View>
      <RowSkeleton />
      <RowSkeleton />
      <RowSkeleton />
    </View>
  ) : !signedIn ? (
    <View className="py-pause">
      <EmptyState
        title="Your enquiries live here"
        description="Sign in to message a lister, ask for a viewing and follow the reply."
        action={{ label: "Sign in or create account", onPress: () => router.push("/sign-in") }}
      />
    </View>
  ) : active.failed ? (
    <LoadError what="your enquiries" onRetry={() => void active.reload()} />
  ) : received ? (
    <View className="py-pause">
      <EmptyState title="No enquiries received yet" description="Messages from tenants about your listings will appear here." />
    </View>
  ) : (
    <View className="py-pause">
      <EmptyState
        title="No enquiries sent yet"
        description="Open a home and tap Enquire to message the lister."
        action={{ label: "Browse homes", onPress: () => router.navigate("/") }}
      />
    </View>
  );

  return (
    <FlatList
      className="bg-background"
      data={items}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <EnquiryRow enquiry={item} received={received} onStatus={(status) => setStatus(item, status)} />}
      ItemSeparatorComponent={() => <View className="h-hairline bg-border" />}
      ListHeaderComponent={
        <View className="gap-item pb-inset">
          <ScreenTitle>Enquiries</ScreenTitle>
          {signedIn && canList ? (
            <SegmentedControl
              options={[
                { label: "Sent", value: "sent" },
                { label: "Received", value: "received" },
              ]}
              value={box}
              onChange={setBox}
            />
          ) : null}
        </View>
      }
      ListEmptyComponent={empty}
      refreshControl={
        signedIn ? <RefreshControl refreshing={active.refreshing} onRefresh={() => void active.reload(true)} tintColor={c.primary} /> : undefined
      }
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        ...readable,
        paddingHorizontal: space.margin,
        paddingTop: pad.paddingTop + space.inset,
        paddingBottom: pad.paddingBottom + space.group,
      }}
    />
  );
}
