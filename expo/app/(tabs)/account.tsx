import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { Toggle } from "@/components/native/Toggle";
import { MenuRow, SafetyNote, ScreenTitle } from "@/components/rentlink/parts";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { useAccount } from "@/lib/account";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { useTabInsets } from "@/lib/tab-insets";
import { persistColorScheme, space, useAppColorScheme, useThemeColors } from "@/lib/theme";

const roleNames: Record<string, string> = { tenant: "Tenant", landlord: "Landlord", agent: "Agent", admin: "RentLink reviewer" };

export default function AccountScreen() {
  const c = useThemeColors();
  const scheme = useAppColorScheme();
  const pad = useTabInsets();
  const toast = useToast();
  const { loading, signedIn, me, email, canList, isAdmin, signOut } = useAccount();
  const [savingAppearance, setSavingAppearance] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const icon = (name: Parameters<typeof symbolProps>[0], tint: string = c.primary) => (
    <SymbolView {...symbolProps(name)} size={22} tintColor={tint} />
  );
  const roles = (me?.roles ?? []).map((role) => roleNames[role] ?? "Member").join(", ");
  const changeAppearance = (dark: boolean) => {
    setSavingAppearance(true);
    void persistColorScheme(dark ? "dark" : "light")
      .catch((error: unknown) => {
        console.error("[Theme] Could not save the selected appearance.", error);
        toast.show({ message: "Couldn't save appearance. Try again." });
      })
      .finally(() => setSavingAppearance(false));
  };
  const handleSignOut = () => {
    if (signingOut) return;
    setSigningOut(true);
    void signOut()
      .catch(() => toast.show({ message: "Couldn't sign out. Try again." }))
      .finally(() => setSigningOut(false));
  };

  return (
    <ScrollView
      className="bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        ...readable,
        paddingHorizontal: space.margin,
        paddingTop: pad.paddingTop + space.inset,
        paddingBottom: pad.paddingBottom + space.group,
        gap: space.group,
      }}
    >
      <ScreenTitle>Account</ScreenTitle>

      {loading ? (
        <Text className="text-[15px] text-muted-foreground">Checking your account…</Text>
      ) : signedIn ? (
        <View className="gap-inline">
          <Text className="text-[22px] font-bold text-foreground">{me?.fullName || "Your account"}</Text>
          {email ? <Text className="text-[15px] text-muted-foreground">{email}</Text> : null}
          {roles ? <Text className="text-[15px] text-muted-foreground">{roles}</Text> : null}
        </View>
      ) : (
        <View className="gap-item">
          <Text className="text-[17px] leading-[23px] text-foreground">
            Sign in to save homes, message listers and ask for viewings. Landlords and agents can list their properties.
          </Text>
          <Button onPress={() => router.push("/sign-in")}>Sign in or create account</Button>
        </View>
      )}

      {signedIn ? (
        <View className="overflow-hidden rounded-card bg-card">
          <MenuRow icon={icon("person")} label="Edit profile" detail="Name and phone number" onPress={() => router.push("/edit-profile")} />
          {canList ? (
            <>
              <View className="ml-[50px] h-hairline bg-border" />
              <MenuRow icon={icon("house")} label="My listings" detail="Add, edit and update availability" onPress={() => router.push("/my-listings")} />
            </>
          ) : null}
          {isAdmin ? (
            <>
              <View className="ml-[50px] h-hairline bg-border" />
              <MenuRow icon={icon("checklist")} label="Review queue" detail="Approve or reject new listings" onPress={() => router.push("/review-queue")} />
            </>
          ) : null}
        </View>
      ) : null}

      <View className="overflow-hidden rounded-card bg-card px-inset py-item">
        <Toggle
          label="Dark mode"
          detail="Use a darker appearance for RentLink"
          value={scheme === "dark"}
          onChange={changeAppearance}
          disabled={savingAppearance}
        />
      </View>

      <SafetyNote />

      <View className="overflow-hidden rounded-card bg-card">
        <MenuRow icon={icon("lock")} label="Privacy and safety" onPress={() => router.push("/privacy")} />
        {signedIn ? (
          <>
            <View className="ml-[50px] h-hairline bg-border" />
            <MenuRow
              icon={icon("rectangle.portrait.and.arrow.right")}
              label={signingOut ? "Signing out…" : "Sign out"}
              onPress={handleSignOut}
            />
            <View className="ml-[50px] h-hairline bg-border" />
            <MenuRow icon={icon("trash", c.destructive)} label="Delete account" destructive onPress={() => router.push("/delete-account")} />
          </>
        ) : null}
      </View>
    </ScrollView>
  );
}
