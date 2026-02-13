import React from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  Platform,
  Dimensions,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/lib/useTheme";
import { subscriptionApps } from "@/lib/data";
import { cardShadow } from "@/lib/shadows";

const { width } = Dimensions.get("window");

export default function ServicesScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  const metaFeatures = [
    { icon: "trending-up-outline" as const, label: "Campaign Setup" },
    { icon: "people-outline" as const, label: "Audience Targeting" },
    { icon: "color-palette-outline" as const, label: "Creative Design" },
    { icon: "analytics-outline" as const, label: "Performance Reports" },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingTop: topPadding + 16 }]}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.pageTitle, { color: colors.text }]}>Services</Text>
            <Text style={[styles.pageSubtitle, { color: colors.textSecondary }]}>
              Grow your business with us
            </Text>
          </View>
          <View style={[styles.headerIcon, { backgroundColor: colors.tint + "15" }]}>
            <Ionicons name="rocket-outline" size={22} color={colors.tint} />
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [{ opacity: pressed ? 0.96 : 1 }]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push("/service-detail");
          }}
        >
          <LinearGradient
            colors={isDark ? ["#0D9488", "#0F766E", "#115E59"] : ["#14B8A6", "#0D9488", "#0F766E"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroCard}
          >
            <View style={styles.heroTopRow}>
              <View style={styles.heroIconWrap}>
                <Ionicons name="logo-facebook" size={18} color="#FFF" />
                <Ionicons name="logo-instagram" size={18} color="#FFF" />
              </View>
              <View style={styles.heroBadgeRow}>
                <View style={styles.heroBadge}>
                  <Ionicons name="star" size={10} color="#FCD34D" />
                  <Text style={styles.heroBadgeText}>Premium</Text>
                </View>
                <View style={[styles.heroBadge, { backgroundColor: "rgba(255,255,255,0.2)" }]}>
                  <Ionicons name="flame" size={10} color="#FB923C" />
                  <Text style={styles.heroBadgeText}>Popular</Text>
                </View>
              </View>
            </View>

            <Text style={styles.heroTitle}>Meta Ads Setup</Text>
            <Text style={styles.heroDesc}>
              Professional Facebook & Instagram ad campaigns to reach your target audience and grow your business.
            </Text>

            <View style={styles.heroFeatureGrid}>
              {metaFeatures.map((f) => (
                <View key={f.label} style={styles.heroFeatureItem}>
                  <View style={styles.heroFeatureIconBg}>
                    <Ionicons name={f.icon} size={16} color="#FFF" />
                  </View>
                  <Text style={styles.heroFeatureLabel}>{f.label}</Text>
                </View>
              ))}
            </View>

            <View style={styles.heroBottom}>
              <View>
                <Text style={styles.heroStarting}>Starting from</Text>
                <Text style={styles.heroPrice}>Rs. 499<Text style={styles.heroPriceSuffix}>/week</Text></Text>
              </View>
              <View style={styles.heroArrow}>
                <Text style={styles.heroArrowText}>Get Started</Text>
                <Ionicons name="arrow-forward" size={16} color="#FFF" />
              </View>
            </View>
          </LinearGradient>
        </Pressable>

        <View style={[styles.statsRow, cardShadow(colors.cardShadow)]}>
          {[
            { value: "500+", label: "Campaigns", icon: "rocket-outline" as const },
            { value: "98%", label: "Success", icon: "checkmark-circle-outline" as const },
            { value: "24/7", label: "Support", icon: "headset-outline" as const },
          ].map((stat) => (
            <View key={stat.label} style={[styles.statItem, { backgroundColor: colors.card }]}>
              <Ionicons name={stat.icon} size={20} color={colors.tint} />
              <Text style={[styles.statValue, { color: colors.text }]}>{stat.value}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{stat.label}</Text>
            </View>
          ))}
        </View>

        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <View style={[styles.sectionDot, { backgroundColor: colors.tint }]} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>App Subscriptions</Text>
          </View>
          <Pressable
            style={[styles.viewAllBtn, { backgroundColor: colors.tint + "12" }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push("/subscriptions");
            }}
          >
            <Text style={[styles.viewAllText, { color: colors.tint }]}>View All</Text>
            <Ionicons name="chevron-forward" size={14} color={colors.tint} />
          </Pressable>
        </View>

        <Text style={[styles.sectionSubtext, { color: colors.textSecondary }]}>
          Premium app subscriptions at the best prices
        </Text>

        <View style={styles.subGrid}>
          {subscriptionApps.slice(0, 4).map((app, index) => (
            <Pressable
              key={app.id}
              style={({ pressed }) => [
                styles.subCard,
                { backgroundColor: colors.card, opacity: pressed ? 0.92 : 1 },
                cardShadow(colors.cardShadow),
              ]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push("/subscriptions");
              }}
            >
              {index === 0 && (
                <View style={[styles.bestDealBadge, { backgroundColor: "#10B981" }]}>
                  <Text style={styles.bestDealText}>Best Deal</Text>
                </View>
              )}
              <View style={[styles.subIconWrap, { backgroundColor: app.color + "12" }]}>
                <View style={[styles.subIconInner, { backgroundColor: app.color + "20" }]}>
                  <MaterialCommunityIcons name={app.icon as any} size={26} color={app.color} />
                </View>
              </View>
              <Text style={[styles.subName, { color: colors.text }]} numberOfLines={1}>{app.name}</Text>
              <Text style={[styles.subDesc, { color: colors.textSecondary }]} numberOfLines={1}>{app.description}</Text>
              <View style={styles.subPriceRow}>
                <Text style={[styles.subPrice, { color: colors.tint }]}>Rs. {app.price}</Text>
                <Text style={[styles.subPeriod, { color: colors.textSecondary }]}>/mo</Text>
              </View>
            </Pressable>
          ))}
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.ctaCard,
            { backgroundColor: isDark ? colors.card : "#F0FDFA", opacity: pressed ? 0.92 : 1, borderColor: colors.tint + "30" },
            cardShadow(colors.cardShadow),
          ]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push("/chat");
          }}
        >
          <View style={[styles.ctaIconBg, { backgroundColor: colors.tint + "15" }]}>
            <Ionicons name="chatbubbles" size={24} color={colors.tint} />
          </View>
          <View style={styles.ctaContent}>
            <Text style={[styles.ctaTitle, { color: colors.text }]}>Need help choosing?</Text>
            <Text style={[styles.ctaDesc, { color: colors.textSecondary }]}>Chat with our team for personalized advice</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.tint} />
        </Pressable>

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

const cardWidth = (width - 52) / 2;

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: 20 },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  pageTitle: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    marginBottom: 2,
  },
  pageSubtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  heroCard: {
    borderRadius: 24,
    padding: 22,
    marginBottom: 20,
  },
  heroTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  heroIconWrap: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: "rgba(255,255,255,0.15)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  heroBadgeRow: {
    flexDirection: "row",
    gap: 6,
  },
  heroBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255,255,255,0.15)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  heroBadgeText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    color: "#FFF",
  },
  heroTitle: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    color: "#FFF",
    marginBottom: 8,
  },
  heroDesc: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.85)",
    lineHeight: 21,
    marginBottom: 18,
  },
  heroFeatureGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 20,
  },
  heroFeatureItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.12)",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  heroFeatureIconBg: {
    width: 24,
    height: 24,
    borderRadius: 7,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroFeatureLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: "rgba(255,255,255,0.9)",
  },
  heroBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.15)",
    paddingTop: 14,
  },
  heroStarting: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.6)",
    marginBottom: 2,
  },
  heroPrice: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: "#FFF",
  },
  heroPriceSuffix: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.7)",
  },
  heroArrow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  heroArrowText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: "#FFF",
  },
  statsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 28,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 16,
    gap: 4,
  },
  statValue: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  statLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sectionDot: {
    width: 4,
    height: 20,
    borderRadius: 2,
  },
  sectionTitle: {
    fontSize: 19,
    fontFamily: "Inter_700Bold",
  },
  viewAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  viewAllText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  sectionSubtext: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginLeft: 12,
    marginBottom: 16,
  },
  subGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 20,
  },
  subCard: {
    width: cardWidth,
    padding: 16,
    borderRadius: 18,
    alignItems: "center",
    gap: 8,
    position: "relative",
    overflow: "hidden",
  },
  bestDealBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    zIndex: 1,
  },
  bestDealText: {
    fontSize: 9,
    fontFamily: "Inter_700Bold",
    color: "#FFF",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  subIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  subIconInner: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  subName: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    textAlign: "center",
  },
  subDesc: {
    fontSize: 10,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 14,
  },
  subPriceRow: {
    flexDirection: "row",
    alignItems: "baseline",
  },
  subPrice: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
  subPeriod: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  ctaCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 18,
    gap: 14,
    borderWidth: 1,
  },
  ctaIconBg: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  ctaContent: {
    flex: 1,
  },
  ctaTitle: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 2,
  },
  ctaDesc: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
});
