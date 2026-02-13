import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  Alert,
  Platform,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/useTheme";
import { getOttApps } from "@/lib/admin-storage";
import type { OttApp } from "@/lib/admin-storage";
import { saveSubRequest } from "@/lib/storage";
import { Orders } from "@/lib/firestore";
import { cardShadow } from "@/lib/shadows";

export default function SubscriptionsScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const [requestedApps, setRequestedApps] = useState<Set<string>>(new Set());
  const [loadingApp, setLoadingApp] = useState<string | null>(null);
  const [apps, setApps] = useState<OttApp[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getOttApps().then((a) => { setApps(a); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  async function handleRequest(app: OttApp) {
    if (!user) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoadingApp(app.id);
    try {
      await saveSubRequest({
        appId: app.id,
        appName: app.name,
        userName: user.name,
        userEmail: user.email,
      });
      await Orders.create({
        user_id: user.id,
        user_name: user.name,
        user_email: user.email,
        service_name: "Premium Subscription",
        plan: app.name,
        price: app.price,
        details: `Duration: ${app.durationMonths ? app.durationMonths + " Month(s)" : app.durationYear ? app.durationYear + " Year(s)" : "N/A"}`,
      });
      setRequestedApps((prev) => new Set(prev).add(app.id));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Request Sent", `Your ${app.name} subscription request has been submitted.`);
    } catch {
      Alert.alert("Error", "Failed to submit request. Please try again.");
    } finally {
      setLoadingApp(null);
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.headerBar, { paddingTop: topPadding + 8 }]}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Premium Subscriptions</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={[styles.pageDesc, { color: colors.textSecondary }]}>
          Get premium app subscriptions at the best prices. Choose your favorite apps below.
        </Text>

        {loading ? (
          <ActivityIndicator size="large" color={colors.tint} style={{ marginTop: 40 }} />
        ) : apps.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="tv-outline" size={48} color={colors.textSecondary + "60"} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No apps available right now</Text>
          </View>
        ) : (
          apps.map((app) => {
            const isRequested = requestedApps.has(app.id);
            const isLoading = loadingApp === app.id;

            return (
              <View key={app.id} style={[styles.appCard, { backgroundColor: colors.card }, cardShadow(colors.cardShadow, 4)]}>
                <View style={styles.appCardHeader}>
                  <View style={[styles.appIconContainer, { backgroundColor: app.color + "15" }]}>
                    <MaterialCommunityIcons name={app.icon as any} size={28} color={app.color} />
                  </View>
                  <View style={styles.appInfo}>
                    <Text style={[styles.appName, { color: colors.text }]}>{app.name}</Text>
                    <Text style={[styles.appDesc, { color: colors.textSecondary }]} numberOfLines={2}>
                      {app.description}
                    </Text>
                  </View>
                </View>

                <View style={[styles.appCardFooter, { borderTopColor: colors.border }]}>
                  <View>
                    <Text style={[styles.priceLabel, { color: colors.textSecondary }]}>
                      {app.durationYear && parseInt(app.durationYear) > 0 ? "Yearly" : app.durationMonths && parseInt(app.durationMonths) > 1 ? `${app.durationMonths} Months` : "Monthly"}
                    </Text>
                    <Text style={[styles.priceValue, { color: colors.text }]}>
                      Rs. {app.price}
                      <Text style={[styles.priceUnit, { color: colors.textSecondary }]}>
                        {app.durationYear && parseInt(app.durationYear) > 0 ? "/yr" : app.durationMonths && parseInt(app.durationMonths) > 1 ? `/${app.durationMonths}mo` : "/mo"}
                      </Text>
                    </Text>
                  </View>
                  <Pressable
                    style={({ pressed }) => [
                      styles.requestButton,
                      {
                        backgroundColor: isRequested ? colors.success + "15" : colors.tint,
                        opacity: pressed ? 0.9 : 1,
                      },
                    ]}
                    onPress={() => handleRequest(app)}
                    disabled={isRequested || isLoading}
                  >
                    {isLoading ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : isRequested ? (
                      <>
                        <Ionicons name="checkmark" size={16} color={colors.success} />
                        <Text style={[styles.requestText, { color: colors.success }]}>Requested</Text>
                      </>
                    ) : (
                      <>
                        <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
                        <Text style={[styles.requestText, { color: "#FFFFFF" }]}>Subscribe</Text>
                      </>
                    )}
                  </Pressable>
                </View>
              </View>
            );
          })
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerBar: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingBottom: 12,
  },
  headerTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  scrollContent: { paddingHorizontal: 20 },
  pageDesc: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22, marginBottom: 20 },
  emptyState: { alignItems: "center", paddingVertical: 48, gap: 10 },
  emptyText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  appCard: { borderRadius: 18, marginBottom: 14, overflow: "hidden" },
  appCardHeader: { flexDirection: "row", padding: 18, gap: 14 },
  appIconContainer: { width: 56, height: 56, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  appInfo: { flex: 1, justifyContent: "center" },
  appName: { fontSize: 17, fontFamily: "Inter_700Bold", marginBottom: 4 },
  appDesc: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18 },
  appCardFooter: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 18, paddingVertical: 14, borderTopWidth: 1,
  },
  priceLabel: { fontSize: 11, fontFamily: "Inter_500Medium", textTransform: "uppercase" as const, letterSpacing: 0.5 },
  priceValue: { fontSize: 20, fontFamily: "Inter_700Bold" },
  priceUnit: { fontSize: 13, fontFamily: "Inter_400Regular" },
  requestButton: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12 },
  requestText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
});
