import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { View } from "react-native";

import { DateField, HeaderActions, Toggle } from "@/components/native";
import { FormScreen } from "@/components/rentlink/FormScreen";
import { SafetyNote } from "@/components/rentlink/parts";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { ApiError, createEnquiry } from "@/lib/api.gen";
import { success } from "@/lib/haptics";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

function tomorrowAtTen(): Date {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(10, 0, 0, 0);
  return date;
}

export default function EnquireScreen() {
  const { id, title } = useLocalSearchParams<{ id: string; title?: string }>();
  const c = useThemeColors();
  const [message, setMessage] = useState("Hello, I'm interested in this home. Is it still available?");
  const [wantViewing, setWantViewing] = useState(false);
  const [viewing, setViewing] = useState(tomorrowAtTen);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const send = async () => {
    const text = message.trim();
    if (!text) {
      setError("Write a short message for the lister.");
      return;
    }
    if (wantViewing && viewing.getTime() < Date.now()) {
      setError("Choose a viewing time in the future.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await createEnquiry({ propertyId: id, message: text, preferredViewingAt: wantViewing ? viewing.toISOString() : null });
      success();
      setSent(true);
    } catch (e) {
      setError(
        e instanceof ApiError && (e.status === 409 || e.status === 404)
          ? "This home is no longer available, so the enquiry was not sent."
          : "Your enquiry wasn't sent. Check your connection and try again; your message is still here.",
      );
    } finally {
      setBusy(false);
    }
  };

  const close = <HeaderActions actions={[{ icon: "xmark", label: "Close", onPress: () => router.back() }]} />;

  if (sent) {
    return (
      <FormScreen>
        {close}
        <View className="items-center gap-item pt-group">
          <SymbolView {...symbolProps("checkmark.circle.fill")} size={64} tintColor={c.primary} />
          <Text accessibilityRole="header" className="text-center text-[28px] font-extrabold tracking-tight text-foreground">
            Enquiry sent
          </Text>
          <Text className="text-center text-[17px] leading-[23px] text-muted-foreground">
            The lister can now see your message, name and phone number. You can follow the reply under Enquiries.
          </Text>
        </View>
        <SafetyNote />
        <Button
          onPress={() => {
            router.dismissAll();
            router.navigate("/enquiries");
          }}
        >
          See my enquiries
        </Button>
        <Button variant="ghost" onPress={() => router.back()}>
          Back to the home
        </Button>
      </FormScreen>
    );
  }

  return (
    <FormScreen>
      {close}
      {title ? <Text className="text-[17px] font-semibold text-foreground">{title}</Text> : null}
      <View className="gap-inline">
        <Text className="text-[15px] font-semibold text-foreground">Your message</Text>
        <Input
          accessibilityLabel="Your message"
          value={message}
          onChangeText={setMessage}
          multiline
          maxLength={1000}
          textAlignVertical="top"
          className="min-h-[120px]"
        />
      </View>
      <Toggle label="Ask for a viewing" detail="Suggest a day and time to see the home" value={wantViewing} onChange={setWantViewing} />
      {wantViewing ? (
        <View className="gap-stack">
          <DateField label="Day" value={viewing} onChange={setViewing} mode="date" />
          <DateField label="Time" value={viewing} onChange={setViewing} mode="time" />
        </View>
      ) : null}
      {error ? <Text className="text-[15px] text-destructive">{error}</Text> : null}
      <Button disabled={busy} className={busy ? "opacity-60" : ""} onPress={() => void send()}>
        {busy ? "Sending…" : "Send enquiry"}
      </Button>
      <Text className="text-[13px] text-muted-foreground">Your name and phone number are shared with this lister.</Text>
    </FormScreen>
  );
}
