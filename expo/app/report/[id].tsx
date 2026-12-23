import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { HeaderActions } from "@/components/native";
import { FormScreen } from "@/components/rentlink/FormScreen";
import { Chip, Field } from "@/components/rentlink/parts";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { createReport, type CreateReportInput } from "@/lib/api.gen";

const reasons: { value: CreateReportInput["reason"]; label: string }[] = [
  { value: "suspicious", label: "Looks like a scam" },
  { value: "inaccurate", label: "Wrong details" },
  { value: "duplicate", label: "Duplicate" },
  { value: "inappropriate", label: "Inappropriate" },
  { value: "other", label: "Something else" },
];

export default function ReportScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const toast = useToast();
  const [reason, setReason] = useState<CreateReportInput["reason"]>("suspicious");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    setBusy(true);
    setError(null);
    try {
      await createReport({ propertyId: id, reason, details: details.trim() });
      toast.show({ message: "Report sent to RentLink", symbol: "checkmark.circle" });
      router.back();
    } catch {
      setError("Your report wasn't sent. Check your connection and try again.");
      setBusy(false);
    }
  };

  return (
    <FormScreen>
      <HeaderActions actions={[{ icon: "xmark", label: "Close", onPress: () => router.back() }]} />
      <Text className="text-[17px] leading-[23px] text-foreground">What is wrong with this listing? A RentLink reviewer will look at it.</Text>
      <View className="flex-row flex-wrap gap-stack">
        {reasons.map((option) => (
          <Chip key={option.value} label={option.label} selected={reason === option.value} onPress={() => setReason(option.value)} />
        ))}
      </View>
      <Field
        label="Details (optional)"
        value={details}
        onChangeText={setDetails}
        multiline
        maxLength={1000}
        textAlignVertical="top"
        className="min-h-[96px]"
        placeholder="What did you notice?"
      />
      {error ? <Text className="text-[15px] text-destructive">{error}</Text> : null}
      <Button disabled={busy} className={busy ? "opacity-60" : ""} onPress={() => void send()}>
        {busy ? "Sending…" : "Send report"}
      </Button>
    </FormScreen>
  );
}
