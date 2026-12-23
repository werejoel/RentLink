import { router } from "expo-router";
import { useState } from "react";

import { HeaderActions } from "@/components/native";
import { FormScreen } from "@/components/rentlink/FormScreen";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useAccount } from "@/lib/account";
import { deleteAccount } from "@/lib/api.gen";

export default function DeleteAccountScreen() {
  const { signOut } = useAccount();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remove = async () => {
    setBusy(true);
    setError(null);
    try {
      await deleteAccount();
      await signOut();
      router.dismissAll();
      router.navigate("/");
    } catch {
      setError("Your account wasn't deleted. Check your connection and try again.");
      setBusy(false);
    }
  };

  return (
    <FormScreen>
      <HeaderActions actions={[{ icon: "xmark", label: "Close", onPress: () => router.back() }]} />
      <Text accessibilityRole="header" className="text-[22px] font-bold text-foreground">
        Delete your RentLink account?
      </Text>
      <Text className="text-[17px] leading-[24px] text-foreground">
        This removes your profile, saved homes, enquiries, reports and any listings you created. It cannot be undone.
      </Text>
      {error ? <Text className="text-[15px] text-destructive">{error}</Text> : null}
      <Button disabled={busy} className={`bg-destructive active:bg-destructive/90 ${busy ? "opacity-60" : ""}`} onPress={() => void remove()}>
        {busy ? "Deleting…" : "Delete my account"}
      </Button>
      <Button variant="ghost" onPress={() => router.back()}>
        Keep my account
      </Button>
    </FormScreen>
  );
}
