import { router, usePathname } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useAccount } from "@/lib/account";
import { tabs } from "@/lib/tabs";
import { useThemeColors } from "@/lib/theme";

function activeTabForPath(pathname: string): string {
  if (pathname === "/map") return "map";
  if (pathname === "/saved") return "saved";
  if (pathname === "/enquiries" || pathname.startsWith("/enquire/")) return "enquiries";
  if (pathname === "/my-properties" || pathname === "/my-listings" || pathname === "/listing-form") return "my-properties";
  if (
    pathname === "/account" ||
    ["/sign-in", "/edit-profile", "/my-listings", "/listing-form", "/review-queue", "/privacy", "/delete-account"].some(
      (path) => pathname === path || pathname.startsWith(`${path}/`),
    )
  ) {
    return "account";
  }
  return "index";
}

export function DesktopSidebar({ compact }: { compact: boolean }) {
  const colors = useThemeColors();
  const pathname = usePathname();
  const { email, me } = useAccount();
  const activeTab = activeTabForPath(pathname);
  const displayName = me?.fullName?.trim() || (email ? email.split("@")[0] : "Your account");
  const initials = email
    ? displayName
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.charAt(0))
        .join("")
        .toUpperCase()
    : null;

  return (
    <View
      style={{
        width: compact ? 76 : 248,
        flexShrink: 0,
        paddingHorizontal: compact ? 8 : 16,
        paddingVertical: 24,
        justifyContent: "space-between",
        backgroundColor: colors.card,
        borderRightWidth: StyleSheet.hairlineWidth,
        borderRightColor: colors.border,
      }}
    >
      <View>
        <View
          style={{
            flexDirection: compact ? "column" : "row",
            alignItems: "center",
            justifyContent: compact ? "center" : "flex-start",
            gap: compact ? 8 : 10,
            marginBottom: 32,
          }}
        >
          <View
            style={{
              width: 38,
              height: 38,
              borderRadius: 13,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: colors.primary,
            }}
          >
            <SymbolView name={{ web: "home" }} tintColor={colors.primaryForeground} size={20} />
          </View>
          {!compact ? (
            <View>
              <Text style={{ color: colors.foreground, fontSize: 18, fontWeight: "800", letterSpacing: -0.5 }}>
                RentLink
              </Text>
              <Text style={{ color: colors.mutedForeground, fontSize: 11, fontWeight: "600", letterSpacing: 1.2 }}>
                UGANDA
              </Text>
            </View>
          ) : null}
        </View>

        <Text
          style={{
            color: colors.mutedForeground,
            fontSize: 10,
            fontWeight: "700",
            letterSpacing: 1.2,
            marginBottom: 10,
            marginLeft: compact ? 0 : 10,
            textAlign: compact ? "center" : "left",
          }}
        >
          MENU
        </Text>
        <View accessibilityRole="tablist" style={{ gap: 6 }}>
          {tabs.map((tab) => {
            const selected = activeTab === tab.name;
            const tint = selected ? colors.primary : colors.mutedForeground;
            return (
              <Pressable
                key={tab.name}
                accessibilityRole="tab"
                accessibilityLabel={tab.title}
                accessibilityState={{ selected }}
                onPress={() => router.navigate(tab.name === "index" ? "/" : `/${tab.name}`)}
                style={{
                  minHeight: compact ? 58 : 46,
                  paddingHorizontal: compact ? 5 : 12,
                  borderRadius: 14,
                  flexDirection: compact ? "column" : "row",
                  alignItems: "center",
                  justifyContent: compact ? "center" : "flex-start",
                  gap: compact ? 4 : 12,
                  backgroundColor: selected ? colors.secondary : "transparent",
                }}
              >
                <SymbolView name={{ web: tab.md }} tintColor={tint} size={20} />
                <Text
                  numberOfLines={1}
                  style={{
                    color: selected ? colors.foreground : colors.mutedForeground,
                    fontSize: compact ? 10 : 14,
                    fontWeight: selected ? "700" : "600",
                  }}
                >
                  {tab.title}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={email ? `Account profile for ${displayName}` : "Sign in or create an account"}
        onPress={() => router.navigate("/account")}
        style={{
          minHeight: compact ? 58 : 68,
          padding: compact ? 4 : 10,
          borderRadius: 16,
          flexDirection: compact ? "column" : "row",
          alignItems: "center",
          justifyContent: compact ? "center" : "flex-start",
          gap: compact ? 5 : 10,
          backgroundColor: colors.secondary,
        }}
      >
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.primary,
          }}
        >
          {initials ? (
            <Text style={{ color: colors.primaryForeground, fontSize: 13, fontWeight: "800" }}>{initials}</Text>
          ) : (
            <SymbolView name={{ web: "person" }} tintColor={colors.primaryForeground} size={18} />
          )}
        </View>
        {!compact ? (
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={{ color: colors.foreground, fontSize: 13, fontWeight: "700" }}>
              {displayName}
            </Text>
            <Text numberOfLines={1} style={{ color: colors.mutedForeground, fontSize: 11, marginTop: 2 }}>
              {email ?? "Sign in or create account"}
            </Text>
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}
