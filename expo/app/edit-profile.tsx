import { router } from "expo-router";
import { useEffect, useState } from "react";

import { FormScreen } from "@/components/rentlink/FormScreen";
import { Field } from "@/components/rentlink/parts";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { useAccount } from "@/lib/account";
import { updateProfile } from "@/lib/api.gen";

export default function EditProfileScreen() {
  const { me, refreshMe } = useAccount();
  const toast = useToast();
  const [fullName, setFullName] = useState(me?.fullName ?? "");
  const [phone, setPhone] = useState(me?.phone ?? "");
  const [loaded, setLoaded] = useState(me !== null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (me && !loaded) {
      setFullName(me.fullName);
      setPhone(me.phone ?? "");
      setLoaded(true);
    }
  }, [me, loaded]);

  const save = async () => {
    if (!fullName.trim()) {
      setError("Enter your full name.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await updateProfile({ fullName: fullName.trim(), phone: phone.trim() || null });
      await refreshMe();
      toast.show({ message: "Profile saved", symbol: "checkmark.circle" });
      router.back();
    } catch {
      setError("Your profile wasn't saved. Check your connection and try again.");
      setBusy(false);
    }
  };

  return (
    <FormScreen>
      <Field label="Full name" value={fullName} onChangeText={setFullName} autoComplete="name" textContentType="name" error={error} />
      <Field
        label="Phone number"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        placeholder="+256 7XX XXX XXX"
        hint="Shared only with listers you enquire with."
      />
      <Button disabled={busy} className={busy ? "opacity-60" : ""} onPress={() => void save()}>
        {busy ? "Saving…" : "Save"}
      </Button>
      {!loaded ? <Text className="text-[13px] text-muted-foreground">Loading your details…</Text> : null}
    </FormScreen>
  );
}
