import { router } from "expo-router";
import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useAccount } from "@/lib/account";
import {
  createMobileMoneyPayment,
  getMobileMoneyPaymentStatus,
  getMySubscription,
  type CreateMobileMoneyPaymentInput,
} from "@/lib/api.gen";
import { READABLE_WIDTH } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

type Provider = CreateMobileMoneyPaymentInput["provider"];

const providers: { id: Provider; label: string; logo: number }[] = [
  { id: "mtn_momo", label: "MTN MoMo", logo: require("../assets/mtn-momo.png") },
  { id: "airtel_money", label: "Airtel Money", logo: require("../assets/airtel-money.jpg") },
];

export default function SubscribeScreen() {
  const { signedIn } = useAccount();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const subscription = useLoad(getMySubscription, signedIn);
  const [provider, setProvider] = useState<Provider>("mtn_momo");
  const [phone, setPhone] = useState("");
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!paymentId) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const check = async () => {
      try {
        const status = await getMobileMoneyPaymentStatus({ id: paymentId });
        if (cancelled) return;
        if (status.status === "successful") {
          setMessage("Payment verified. Your 7-day access is active.");
          setPaymentId(null);
          await subscription.reload();
          return;
        }
        if (status.status === "failed") {
          setError("The provider declined the payment. Check your mobile-money account and try again.");
          setPaymentId(null);
          return;
        }
        timer = setTimeout(() => void check(), 5000);
      } catch (cause) {
        if (cancelled) return;
        setError(cause instanceof Error ? cause.message : "Could not check the payment status.");
        timer = setTimeout(() => void check(), 8000);
      }
    };
    void check();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [paymentId, subscription.reload]);

  const startPayment = async () => {
    if (!signedIn) {
      router.push("/sign-in");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const payment = await createMobileMoneyPayment({ provider, phone });
      setPaymentId(payment.id);
      setMessage(payment.message);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not start mobile-money payment.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        contentContainerStyle={{
          width: "100%",
          maxWidth: READABLE_WIDTH,
          alignSelf: "center",
          padding: space.group,
          paddingTop: Math.max(insets.top, space.group),
          paddingBottom: Math.max(insets.bottom, space.group),
          gap: space.group,
        }}
      >
        <View className="gap-item">
          <View className="self-start rounded-full bg-secondary px-3 py-1.5">
            <Text className="text-[12px] font-bold uppercase tracking-[1px] text-primary">RentLink weekly pass</Text>
          </View>
          <Text accessibilityRole="header" className="text-[28px] font-extrabold leading-[34px] text-foreground">
            Unlock all the details
          </Text>
          <Text className="text-[16px] leading-[23px] text-muted-foreground">
            Explore rentals with the information you need to choose with confidence.
          </Text>
          <View className="flex-row flex-wrap gap-stack">
            {["Full descriptions", "Exact locations", "Landlord contacts"].map((feature) => (
              <View key={feature} className="rounded-full bg-secondary px-3 py-2">
                <Text className="text-[12px] font-semibold text-secondary-foreground">{feature}</Text>
              </View>
            ))}
          </View>
        </View>

        {subscription.data?.active ? (
          <View className="gap-item rounded-card bg-secondary p-inset">
            <Text className="text-[16px] font-semibold text-foreground">Your access is active</Text>
            <Text className="text-[14px] text-muted-foreground">
              Access ends {new Date(subscription.data.activeUntil ?? "").toLocaleString()}.
            </Text>
          </View>
        ) : null}

        <View className="overflow-hidden rounded-card border border-border bg-card">
          <View className="gap-item bg-primary p-inset">
            <View className="flex-row items-center justify-between gap-stack">
              <View className="flex-1 gap-inline">
                <Text className="text-[12px] font-bold uppercase tracking-[1.4px] text-primary-foreground/80">
                  Weekly access pass
                </Text>
                <View className="flex-row flex-wrap items-baseline gap-inline">
                  <Text className="text-[27px] font-extrabold text-primary-foreground">UGX 12,000</Text>
                  <Text className="text-[14px] font-medium text-primary-foreground/80">/ 7 days</Text>
                </View>
              </View>
              <View className="rounded-full bg-primary-foreground/15 px-3 py-1.5">
                <Text className="text-[12px] font-bold text-primary-foreground">7 DAYS</Text>
              </View>
            </View>
            <Text className="text-[14px] leading-[20px] text-primary-foreground/90">
              One payment unlocks available rental details for a full week.
            </Text>
          </View>

          <View className="gap-item p-inset">
            <View className="gap-inline rounded-control bg-secondary p-3">
              <Text className="text-[14px] font-semibold text-secondary-foreground">Manual renewal</Text>
              <Text className="text-[13px] leading-[18px] text-secondary-foreground">
                You approve each payment on your phone. No automatic debits.
              </Text>
            </View>

            <View className="gap-stack">
              <Text className="text-[15px] font-semibold text-foreground">Choose mobile-money provider</Text>
              <View className="flex-row gap-stack">
                {providers.map((item) => {
                  const selected = provider === item.id;
                  return (
                    <Pressable
                      key={item.id}
                      accessibilityRole="radio"
                      accessibilityLabel={item.label}
                      accessibilityState={{ checked: selected }}
                      onPress={() => setProvider(item.id)}
                      className={`min-h-[84px] flex-1 items-center justify-center gap-inline rounded-control border-2 px-3 py-2 ${
                        selected ? "border-primary bg-primary" : "border-border bg-background"
                      }`}
                    >
                      <Image source={item.logo} contentFit="contain" style={{ width: 40, height: 40 }} />
                      <Text
                        className={`text-center text-[14px] font-semibold ${
                          selected ? "text-primary-foreground" : "text-foreground"
                        }`}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View className="gap-stack">
              <Text className="text-[15px] font-semibold text-foreground">Uganda mobile number</Text>
              <TextInput
                accessibilityLabel="Uganda mobile number"
                autoComplete="tel"
                keyboardType="phone-pad"
                onChangeText={setPhone}
                placeholder="07XX XXX XXX"
                placeholderTextColor={colors.mutedForeground}
                value={phone}
                className="min-h-[48px] rounded-control border border-border bg-background px-3 text-[16px] text-foreground"
              />
            </View>
            {error ? <Text className="text-[14px] text-destructive">{error}</Text> : null}
            {message ? <Text className="text-[14px] text-muted-foreground">{message}</Text> : null}
            {!signedIn ? (
              <Button className="min-h-[52px]" onPress={() => router.push("/sign-in")}>
                Sign in to continue
              </Button>
            ) : (
              <Button
                className="min-h-[52px]"
                disabled={busy || paymentId !== null}
                onPress={() => void startPayment()}
              >
                {busy ? "Starting payment..." : paymentId ? "Waiting for mobile-money approval..." : "Pay UGX 12,000"}
              </Button>
            )}
            <Text className="text-center text-[12px] leading-[17px] text-muted-foreground">
              RentLink never asks for or stores your mobile-money PIN.
            </Text>
          </View>
        </View>

        <Button variant="tinted" onPress={() => router.back()}>
          Back to rental
        </Button>
      </ScrollView>
    </View>
  );
}
