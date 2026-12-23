import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { HeaderActions, SegmentedControl } from "@/components/native";
import { FormScreen } from "@/components/rentlink/FormScreen";
import { Chip, Field } from "@/components/rentlink/parts";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { createAccount, type SignupRole } from "@/lib/account";
import { signIn } from "@/lib/supabase-auth";

const roles: { value: SignupRole; label: string }[] = [
  { value: "tenant", label: "Looking for a home" },
  { value: "landlord", label: "Landlord" },
  { value: "agent", label: "Agent" },
];

export default function SignInScreen() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<SignupRole>("tenant");
  const [errors, setErrors] = useState<{ email?: string; password?: string; fullName?: string; form?: string }>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const mail = email.trim().toLowerCase();
    const next: typeof errors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) next.email = "Enter a valid email address.";
    if (mode === "up" && password.length < 8) next.password = "Use at least 8 characters.";
    if (mode === "in" && !password) next.password = "Enter your password.";
    if (mode === "up" && !fullName.trim()) next.fullName = "Enter your full name.";
    setErrors(next);
    setNotice(null);
    if (Object.keys(next).length > 0) return;
    setBusy(true);
    try {
      if (mode === "in") {
        await signIn(mail, password);
        router.back();
        return;
      }
      const result = await createAccount({ email: mail, password, fullName: fullName.trim(), phone: phone.trim(), role });
      if (result === "signed-in") router.back();
      else if (result === "exists") setErrors({ email: "An account with this email already exists. Sign in instead." });
      else {
        setMode("in");
        setPassword("");
        setNotice("Almost there. Open the link we emailed you to confirm your address, then sign in here.");
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : "";
      setErrors({
        form:
          mode === "in"
            ? /confirm/i.test(message)
              ? "Confirm your email first: open the link we sent you, then sign in."
              : "The email or password is not right."
            : /password/i.test(message)
              ? "Choose a stronger password: it is too short or too common."
              : "We couldn't create your account. Check your connection and try again.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormScreen>
      <HeaderActions actions={[{ icon: "xmark", label: "Close", onPress: () => router.back() }]} />
      <View className="flex-row items-baseline gap-inline">
        <Text className="text-[28px] font-extrabold tracking-tight text-primary">RentLink</Text>
        <Text className="text-[13px] font-semibold uppercase tracking-widest text-muted-foreground">Uganda</Text>
      </View>
      <SegmentedControl
        options={[
          { label: "Sign in", value: "in" },
          { label: "Create account", value: "up" },
        ]}
        value={mode}
        onChange={(value) => {
          setMode(value);
          setErrors({});
        }}
      />
      {notice ? (
        <View className="rounded-card bg-secondary p-inset">
          <Text className="text-[15px] leading-[21px] text-foreground">{notice}</Text>
        </View>
      ) : null}
      {mode === "up" ? (
        <>
          <View className="gap-stack">
            <Text className="text-[15px] font-semibold text-foreground">I am</Text>
            <View className="flex-row flex-wrap gap-stack">
              {roles.map((option) => (
                <Chip key={option.value} label={option.label} selected={role === option.value} onPress={() => setRole(option.value)} />
              ))}
            </View>
          </View>
          <Field label="Full name" value={fullName} onChangeText={setFullName} error={errors.fullName} autoComplete="name" textContentType="name" />
          <Field
            label="Phone number (optional)"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            placeholder="+256 7XX XXX XXX"
            hint="Shared only with listers you enquire with."
          />
        </>
      ) : null}
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
      />
      <Field
        label="Password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        secureTextEntry
        autoCapitalize="none"
        autoComplete={mode === "in" ? "current-password" : "new-password"}
        textContentType={mode === "in" ? "password" : "newPassword"}
        hint={mode === "up" ? "At least 8 characters." : undefined}
      />
      {errors.form ? <Text className="text-[15px] text-destructive">{errors.form}</Text> : null}
      <Button disabled={busy} className={busy ? "opacity-60" : ""} onPress={() => void submit()}>
        {busy ? "One moment…" : mode === "in" ? "Sign in" : "Create account"}
      </Button>
    </FormScreen>
  );
}
