import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { HeaderActions } from "@/components/native";
import { FormScreen } from "@/components/rentlink/FormScreen";
import { Chip, Field } from "@/components/rentlink/parts";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { moderateProperty, type ModeratePropertyInput } from "@/lib/api.gen";

type Decision = ModeratePropertyInput["decision"];
const decisions: { value: Decision; label: string; done: string }[] = [
  { value: "approve", label: "Approve", done: "Listing approved and now public" },
  { value: "request_changes", label: "Ask for changes", done: "Sent back to the lister" },
  { value: "reject", label: "Reject", done: "Listing rejected" },
  { value: "suspend", label: "Suspend", done: "Listing suspended" },
];

export default function ModerateScreen() {
  const { id, title } = useLocalSearchParams<{ id: string; title?: string }>();
  const toast = useToast();
  const [decision, setDecision] = useState<Decision>("approve");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    if (decision !== "approve" && !reason.trim()) {
      setError("Write a short reason so the lister knows what to fix.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await moderateProperty({ id, decision, reason: reason.trim() });
      toast.show({ message: decisions.find((d) => d.value === decision)?.done ?? "Decision recorded", symbol: "checkmark.circle" });
      router.back();
    } catch {
      setError("The decision wasn't recorded. Check your connection and try again.");
      setBusy(false);
    }
  };

  return (
    <FormScreen>
      <HeaderActions actions={[{ icon: "xmark", label: "Close", onPress: () => router.back() }]} />
      {title ? <Text className="text-[17px] font-semibold text-foreground">{title}</Text> : null}
      <Button variant="tinted" onPress={() => router.push({ pathname: "/property/[id]", params: { id } })}>
        View the full listing
      </Button>
      <View className="gap-stack">
        <Text className="text-[15px] font-semibold text-foreground">Decision</Text>
        <View className="flex-row flex-wrap gap-stack">
          {decisions.map((option) => (
            <Chip key={option.value} label={option.label} selected={decision === option.value} onPress={() => setDecision(option.value)} />
          ))}
        </View>
      </View>
      <Field
        label={decision === "approve" ? "Note (optional)" : "Reason"}
        value={reason}
        onChangeText={setReason}
        error={error}
        multiline
        maxLength={500}
        textAlignVertical="top"
        className="min-h-[96px]"
        hint="Your decision, the time and this note are recorded."
      />
      <Button disabled={busy} className={busy ? "opacity-60" : ""} onPress={() => void confirm()}>
        {busy ? "Recording…" : "Confirm decision"}
      </Button>
    </FormScreen>
  );
}
