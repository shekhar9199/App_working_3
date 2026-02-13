import React from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  Alert,
  Platform,
  Switch,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/useTheme";
import { cardShadow } from "@/lib/shadows";

export default function ProfileScreen() {
  const { colors, isDark, themeMode, setThemeMode } = useTheme();
  const insets = useSafeAreaInsets();
  const { user, logout, isAuthenticated, isLoading } = useAuth();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  if (isLoading || !isAuthenticated) return null;

  function handleLogout() {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          await logout();
          router.replace("/auth");
        },
      },
    ]);
  }

  function handleThemeToggle() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (themeMode === "dark") {
      setThemeMode("light");
    } else {
      setThemeMode("dark");
    }
  }

  const initials = (user?.name || "U").charAt(0).toUpperCase();

  const menuSections = [
    {
      title: "Account",
      items: [
        { icon: "person-outline" as const, label: "Edit Profile", subtitle: "Update name, email, phone & password", onPress: () => router.push("/edit-profile") },
        { icon: "bag-handle-outline" as const, label: "My Orders", subtitle: "View your orders & status", onPress: () => router.push("/(tabs)/orders") },
        { icon: "diamond-outline" as const, label: "Subscriptions", subtitle: "Browse premium apps", onPress: () => router.push("/subscriptions") },
      ],
    },
    {
      title: "Support",
      items: [
        { icon: "chatbubbles-outline" as const, label: "Chat with Us", subtitle: "Get help from our team", onPress: () => router.push("/chat") },
        {
          icon: "information-circle-outline" as const,
          label: "About Nexora",
          subtitle: "Version 1.0.0",
          isAbout: true,
          onPress: () => {},
        },
      ],
    },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingTop: topPadding + 16 }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.pageTitle, { color: colors.text }]}>Profile</Text>

        <Pressable onPress={() => router.push("/edit-profile")}>
          <LinearGradient
            colors={isDark ? ["#14B8A6", "#0D9488"] : ["#0D9488", "#0F766E"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.profileCard}
          >
            <View style={styles.avatarRing}>
              <View style={styles.avatarLarge}>
                <Text style={styles.avatarLargeText}>{initials}</Text>
              </View>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{user?.name}</Text>
              <Text style={styles.profileEmail}>{user?.email}</Text>
              {user?.phone ? (
                <Text style={styles.profilePhone}>{user.phone}</Text>
              ) : null}
            </View>
            <Ionicons name="create-outline" size={20} color="rgba(255,255,255,0.7)" />
          </LinearGradient>
        </Pressable>

        <View style={[styles.themeCard, { backgroundColor: colors.card }, cardShadow(colors.cardShadow)]}>
          <View style={styles.themeRow}>
            <View style={[styles.themeIconBg, { backgroundColor: isDark ? "#6366F115" : "#F59E0B15" }]}>
              <Ionicons name={isDark ? "moon" : "sunny"} size={20} color={isDark ? "#6366F1" : "#F59E0B"} />
            </View>
            <View style={styles.themeInfo}>
              <Text style={[styles.themeLabel, { color: colors.text }]}>Dark Mode</Text>
              <Text style={[styles.themeSub, { color: colors.textSecondary }]}>
                {themeMode === "system" ? "Follows device" : themeMode === "dark" ? "Always dark" : "Always light"}
              </Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={handleThemeToggle}
              trackColor={{ false: colors.border, true: colors.tint }}
              thumbColor="#FFFFFF"
            />
          </View>
          <View style={[styles.themeDivider, { backgroundColor: colors.border }]} />
          <View style={styles.themeOptions}>
            {(["light", "dark", "system"] as const).map((mode) => (
              <Pressable
                key={mode}
                style={[
                  styles.themeOption,
                  {
                    backgroundColor: themeMode === mode ? colors.tint + "15" : "transparent",
                    borderColor: themeMode === mode ? colors.tint : colors.border,
                  },
                ]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setThemeMode(mode);
                }}
              >
                <Ionicons
                  name={mode === "light" ? "sunny-outline" : mode === "dark" ? "moon-outline" : "phone-portrait-outline"}
                  size={14}
                  color={themeMode === mode ? colors.tint : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.themeOptionText,
                    { color: themeMode === mode ? colors.tint : colors.textSecondary },
                  ]}
                >
                  {mode.charAt(0).toUpperCase() + mode.slice(1)}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {menuSections.map((section) => (
          <View key={section.title}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>{section.title}</Text>
            <View style={[styles.menuCard, { backgroundColor: colors.card }, cardShadow(colors.cardShadow)]}>
              {section.items.map((item, index) => (
                <React.Fragment key={item.label}>
                  <Pressable
                    style={({ pressed }) => [
                      styles.menuItem,
                      { opacity: pressed ? 0.7 : 1 },
                    ]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      item.onPress();
                    }}
                    onLongPress={(item as any).isAbout ? () => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                      router.push("/admin-login");
                    } : undefined}
                    delayLongPress={800}
                  >
                    <View style={[styles.menuIconContainer, { backgroundColor: colors.tint + "10" }]}>
                      <Ionicons name={item.icon} size={20} color={colors.tint} />
                    </View>
                    <View style={styles.menuItemContent}>
                      <Text style={[styles.menuLabel, { color: colors.text }]}>{item.label}</Text>
                      {item.subtitle && (
                        <Text style={[styles.menuSubtitle, { color: colors.textSecondary }]} numberOfLines={1}>
                          {item.subtitle}
                        </Text>
                      )}
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
                  </Pressable>
                  {index < section.items.length - 1 && (
                    <View style={[styles.divider, { backgroundColor: colors.border }]} />
                  )}
                </React.Fragment>
              ))}
            </View>
          </View>
        ))}

        <Pressable
          style={({ pressed }) => [
            styles.logoutButton,
            { backgroundColor: colors.error + "12", opacity: pressed ? 0.8 : 1 },
          ]}
          onPress={handleLogout}
        >
          <Ionicons name="log-out-outline" size={20} color={colors.error} />
          <Text style={[styles.logoutText, { color: colors.error }]}>Sign Out</Text>
        </Pressable>

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  pageTitle: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    marginBottom: 20,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    borderRadius: 20,
    gap: 16,
    marginBottom: 20,
  },
  avatarRing: {
    width: 68,
    height: 68,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.3)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarLarge: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.25)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarLargeText: {
    color: "#FFFFFF",
    fontSize: 24,
    fontFamily: "Inter_700Bold",
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    marginBottom: 2,
    color: "#FFFFFF",
  },
  profileEmail: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.8)",
  },
  profilePhone: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.6)",
    marginTop: 2,
  },
  themeCard: {
    borderRadius: 18,
    padding: 16,
    marginBottom: 24,
  },
  themeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  themeIconBg: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  themeInfo: {
    flex: 1,
  },
  themeLabel: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  themeSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 1,
  },
  themeDivider: {
    height: 1,
    marginVertical: 12,
  },
  themeOptions: {
    flexDirection: "row",
    gap: 8,
  },
  themeOption: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  themeOptionText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  sectionTitle: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase" as const,
    letterSpacing: 0.5,
    marginBottom: 10,
    marginLeft: 4,
  },
  menuCard: {
    borderRadius: 18,
    paddingVertical: 4,
    marginBottom: 20,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 14,
  },
  menuIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  menuItemContent: {
    flex: 1,
  },
  menuLabel: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
  menuSubtitle: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 1,
  },
  divider: {
    height: 1,
    marginLeft: 66,
    marginRight: 16,
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: 16,
  },
  logoutText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
});
