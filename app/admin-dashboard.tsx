import React, { useState, useEffect, useCallback } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  RefreshControl,
  Platform,
  TextInput,
  Alert,
  Modal,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useAdmin } from "@/lib/admin-context";
import { useTheme } from "@/lib/useTheme";
import {
  getUsers, deleteUser,
  getBookings, deleteBooking, clearAllBookings,
  getContactMessages, deleteContactMessage, clearAllMessages,
  getSubRequests, deleteSubRequest, clearAllSubRequests,
  getWhatsAppNumber, setWhatsAppNumber,
  getOttApps, saveOttApp, updateOttApp, deleteOttApp,
} from "@/lib/admin-storage";
import type { OttApp } from "@/lib/admin-storage";
import type { Booking, ContactMessage, SubRequest } from "@/lib/storage";
import { Chats, Orders as OrdersService, Notifications as NotificationsService } from "@/lib/firestore";

type TabKey = "overview" | "ott" | "bookings" | "messages" | "users" | "chats" | "orders";

const ICON_OPTIONS = [
  "youtube", "movie-open-outline", "television-play", "play-circle-outline",
  "netflix", "spotify", "music-circle-outline", "filmstrip", "video-outline",
  "play-box-outline", "cast-connected", "television", "monitor-cellphone",
];

const COLOR_OPTIONS = [
  "#FF0000", "#00A8E1", "#1A1A2E", "#8B5CF6", "#E50914",
  "#1DB954", "#FF6F00", "#0078D7", "#E91E63", "#00BFA5",
];

const AdminHeader = React.memo(function AdminHeader({ 
  topPadding, isDark, colors, onBack, onLogout 
}: { topPadding: number; isDark: boolean; colors: any; onBack: () => void; onLogout: () => void }) {
  return (
    <View style={[styles.headerBar, { paddingTop: topPadding + 8, backgroundColor: isDark ? "#0F172A" : "#FFFFFF", borderBottomColor: colors.border }]}>
      <Pressable onPress={onBack} hitSlop={12}>
        <Ionicons name="arrow-back" size={24} color={colors.text} />
      </Pressable>
      <Text style={[styles.headerTitle, { color: colors.text }]}>Admin Panel</Text>
      <Pressable onPress={onLogout} hitSlop={12} style={[styles.logoutBtn, { backgroundColor: colors.error + "12" }]}>
        <Ionicons name="log-out-outline" size={18} color={colors.error} />
      </Pressable>
    </View>
  );
});

const AdminTabBar = React.memo(function AdminTabBar({ 
  tabs, activeTab, colors, isDark, onTabChange 
}: { tabs: { key: TabKey; label: string; icon: string }[]; activeTab: TabKey; colors: any; isDark: boolean; onTabChange: (key: TabKey) => void }) {
  return (
    <ScrollView
      horizontal showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.tabBarScroll}
      style={[styles.tabBarContainer, { backgroundColor: isDark ? "#0F172A" : "#FFFFFF", borderBottomColor: colors.border }]}
    >
      {tabs.map((tab) => (
        <Pressable
          key={tab.key}
          style={[styles.tabItem, activeTab === tab.key && { backgroundColor: colors.tint }]}
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onTabChange(tab.key); }}
        >
          <Ionicons name={tab.icon as any} size={16} color={activeTab === tab.key ? "#FFF" : colors.textSecondary} />
          <Text style={[styles.tabText, { color: activeTab === tab.key ? "#FFF" : colors.textSecondary }]}>{tab.label}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
});

export default function AdminDashboardScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { isAdmin, isAdminLoading, adminLogout } = useAdmin();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<Array<{ id: string; name: string; email: string; phone: string }>>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [subRequests, setSubRequests] = useState<SubRequest[]>([]);
  const [ottApps, setOttApps] = useState<OttApp[]>([]);
  const [whatsapp, setWhatsapp] = useState("");
  const [whatsappInput, setWhatsappInput] = useState("");
  const [whatsappSaved, setWhatsappSaved] = useState(false);
  const [adminChats, setAdminChats] = useState<any[]>([]);
  const [allOrders, setAllOrders] = useState<any[]>([]);

  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ type: string; id: string; name: string } | null>(null);

  const [ottModalVisible, setOttModalVisible] = useState(false);
  const [editingOtt, setEditingOtt] = useState<OttApp | null>(null);
  const [ottForm, setOttForm] = useState({ name: "", description: "", price: "", icon: "play-circle-outline", color: "#8B5CF6", durationMonths: "1", durationYear: "" });

  useEffect(() => {
    if (!isAdminLoading && !isAdmin) router.replace("/admin-login");
  }, [isAdmin, isAdminLoading]);

  const loadData = useCallback(async () => {
    try {
      const [u, b, m, s, w, o, chats, orders] = await Promise.all([
        getUsers(), getBookings(), getContactMessages(),
        getSubRequests(), getWhatsAppNumber(), getOttApps(),
        Chats.getAll(), OrdersService.getAll(),
      ]);
      setUsers(u); setBookings(b); setMessages(m);
      setSubRequests(s); setWhatsapp(w); setWhatsappInput(w); setOttApps(o);
      setAdminChats(chats);
      setAllOrders(orders);
    } catch {} finally { setLoading(false); }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  async function onRefresh() {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }

  function handleLogout() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    adminLogout();
    router.replace("/(tabs)");
  }

  function confirmDelete(type: string, id: string, name: string) {
    setDeleteTarget({ type, id, name });
    setDeleteModalVisible(true);
  }

  async function executeDelete() {
    if (!deleteTarget) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    try {
      if (deleteTarget.type === "booking") await deleteBooking(deleteTarget.id);
      else if (deleteTarget.type === "message") await deleteContactMessage(deleteTarget.id);
      else if (deleteTarget.type === "subscription") await deleteSubRequest(deleteTarget.id);
      else if (deleteTarget.type === "user") await deleteUser(deleteTarget.id);
      else if (deleteTarget.type === "ott") await deleteOttApp(deleteTarget.id);
      else if (deleteTarget.type === "chat") {
        await Chats.deleteChat(deleteTarget.id);
      }
      await loadData();
    } catch { Alert.alert("Error", "Failed to delete item"); }
    setDeleteModalVisible(false);
    setDeleteTarget(null);
  }

  async function handleClearAll(type: "bookings" | "messages" | "subscriptions") {
    const labels = { bookings: "bookings", messages: "messages", subscriptions: "subscription requests" };
    Alert.alert("Clear All", `Delete all ${labels[type]}? This cannot be undone.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete All", style: "destructive", onPress: async () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        if (type === "bookings") await clearAllBookings();
        if (type === "messages") await clearAllMessages();
        if (type === "subscriptions") await clearAllSubRequests();
        await loadData();
      }},
    ]);
  }

  async function handleSaveWhatsApp() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await setWhatsAppNumber(whatsappInput);
    setWhatsapp(whatsappInput);
    setWhatsappSaved(true);
    setTimeout(() => setWhatsappSaved(false), 2000);
  }

  function openOttModal(app?: OttApp) {
    if (app) {
      setEditingOtt(app);
      setOttForm({ name: app.name, description: app.description, price: app.price, icon: app.icon, color: app.color, durationMonths: app.durationMonths || "1", durationYear: app.durationYear || "" });
    } else {
      setEditingOtt(null);
      setOttForm({ name: "", description: "", price: "", icon: "play-circle-outline", color: "#8B5CF6", durationMonths: "1", durationYear: "" });
    }
    setOttModalVisible(true);
  }

  async function handleSaveOtt() {
    if (!ottForm.name.trim() || !ottForm.price.trim()) {
      Alert.alert("Missing Fields", "Name and price are required.");
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      if (editingOtt) {
        await updateOttApp(editingOtt.id, ottForm);
      } else {
        await saveOttApp(ottForm);
      }
      await loadData();
      setOttModalVisible(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch { Alert.alert("Error", "Failed to save app"); }
  }

  async function handleChatWithUser(order: any) {
    try {
      const userChats = await Chats.getByUser(order.user_id);
      const orderChat = userChats.find((c: any) => 
        c.issueType?.includes(`Order #${order.id}`) && c.status === "open"
      );
      if (orderChat) {
        router.push({ pathname: "/admin-chat", params: { chatId: orderChat.chatId } });
        return;
      }
      const data = await Chats.create(
        order.user_id,
        order.user_name || "User",
        order.service_name,
        `Order #${order.id} - ${order.plan}`
      );
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      router.push({ pathname: "/admin-chat", params: { chatId: data.chat.chatId } });
    } catch {
      Alert.alert("Error", "Failed to start chat");
    }
  }

  async function handleStatusChange(orderId: string, newStatus: string) {
    try {
      const order = await OrdersService.updateStatus(orderId, newStatus);
      if (order) {
        const statusLabels: Record<string, string> = {
          pending: "Pending", in_progress: "In Progress", completed: "Completed", cancelled: "Cancelled"
        };
        await NotificationsService.create({
          user_id: order.user_id,
          title: "Order Status Updated",
          message: `Your order #${order.id} (${order.service_name} - ${order.plan}) has been updated to ${statusLabels[newStatus] || newStatus}.`,
          type: "order_update",
          order_id: order.id,
        });
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await loadData();
    } catch {
      Alert.alert("Error", "Failed to update order status");
    }
  }

  function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }

  if (isAdminLoading || !isAdmin) return null;
  if (loading) return (
    <View style={[styles.container, { backgroundColor: colors.background, alignItems: "center", justifyContent: "center" }]}>
      <ActivityIndicator size="large" color={colors.tint} />
    </View>
  );

  const stats = [
    { label: "Users", value: users.length, icon: "people-outline" as const, color: "#3B82F6" },
    { label: "Bookings", value: bookings.length, icon: "calendar-outline" as const, color: "#0D9488" },
    { label: "Premium Orders", value: subRequests.length, icon: "diamond-outline" as const, color: "#F97316" },
    { label: "Chats", value: adminChats.length, icon: "chatbubbles-outline" as const, color: "#06B6D4" },
    { label: "Orders", value: allOrders.length, icon: "bag-outline" as const, color: "#8B5CF6" },
  ];

  const tabs: { key: TabKey; label: string; icon: string }[] = [
    { key: "overview", label: "Overview", icon: "grid-outline" },
    { key: "chats", label: "Chats", icon: "chatbubbles-outline" },
    { key: "ott", label: "OTT Apps", icon: "tv-outline" },
    { key: "bookings", label: "Bookings", icon: "calendar-outline" },
    { key: "messages", label: "Premium Orders", icon: "diamond-outline" },
    { key: "users", label: "Users", icon: "people-outline" },
    { key: "orders", label: "Orders", icon: "bag-outline" },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AdminHeader
        topPadding={topPadding}
        isDark={isDark}
        colors={colors}
        onBack={() => router.back()}
        onLogout={handleLogout}
      />

      <AdminTabBar
        tabs={tabs}
        activeTab={activeTab}
        colors={colors}
        isDark={isDark}
        onTabChange={setActiveTab}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.tint} />}
      >
        {activeTab === "overview" && (
          <>
            <View style={styles.statsGrid}>
              {stats.map((s) => (
                <View key={s.label} style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View style={[styles.statIcon, { backgroundColor: s.color + "15" }]}>
                    <Ionicons name={s.icon} size={18} color={s.color} />
                  </View>
                  <Text style={[styles.statValue, { color: colors.text }]}>{s.value}</Text>
                  <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{s.label}</Text>
                </View>
              ))}
            </View>

            <Text style={[styles.sectionTitle, { color: colors.text }]}>WhatsApp Contact</Text>
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.cardRow}>
                <View style={[styles.iconCircle, { backgroundColor: "#25D36615" }]}>
                  <Ionicons name="logo-whatsapp" size={20} color="#25D366" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardLabel, { color: colors.text }]}>Phone Number</Text>
                  <Text style={[styles.cardHint, { color: colors.textSecondary }]}>Shown on the floating chat button</Text>
                </View>
              </View>
              <View style={[styles.inputRow, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
                <Text style={[styles.inputPrefix, { color: colors.textSecondary }]}>+</Text>
                <TextInput
                  style={[styles.inputField, { color: colors.text }]}
                  placeholder="919876543210"
                  placeholderTextColor={colors.placeholder}
                  value={whatsappInput}
                  onChangeText={setWhatsappInput}
                  keyboardType="phone-pad"
                />
                <Pressable
                  style={[styles.saveBtn, { backgroundColor: whatsappSaved ? "#22C55E" : colors.tint }]}
                  onPress={handleSaveWhatsApp}
                >
                  <Ionicons name={whatsappSaved ? "checkmark" : "save-outline"} size={16} color="#FFF" />
                  <Text style={styles.saveBtnText}>{whatsappSaved ? "Saved" : "Save"}</Text>
                </Pressable>
              </View>
            </View>

            <Text style={[styles.sectionTitle, { color: colors.text }]}>Quick Actions</Text>
            <View style={styles.quickGrid}>
              {[
                { label: "Clear Bookings", icon: "calendar-outline", onPress: () => handleClearAll("bookings"), count: bookings.length },
                { label: "Clear Premium Orders", icon: "diamond-outline", onPress: () => handleClearAll("subscriptions"), count: subRequests.length },
              ].map((a) => (
                <Pressable key={a.label} style={[styles.quickCard, { backgroundColor: colors.error + "08", borderColor: colors.error + "25" }]} onPress={a.onPress}>
                  <Ionicons name={a.icon as any} size={20} color={colors.error} />
                  <Text style={[styles.quickLabel, { color: colors.error }]}>{a.label}</Text>
                  <Text style={[styles.quickCount, { color: colors.textSecondary }]}>{a.count} items</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}

        {activeTab === "ott" && (
          <>
            <View style={styles.sectionRow}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>OTT Apps ({ottApps.length})</Text>
              <Pressable style={[styles.addBtn, { backgroundColor: colors.tint }]} onPress={() => openOttModal()}>
                <Ionicons name="add" size={18} color="#FFF" />
                <Text style={styles.addBtnText}>Add App</Text>
              </Pressable>
            </View>

            {ottApps.length === 0 ? (
              <EmptyState icon="tv-outline" text="No OTT apps added yet" colors={colors} />
            ) : (
              ottApps.map((app) => (
                <View key={app.id} style={[styles.ottCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View style={styles.ottCardTop}>
                    <View style={[styles.ottIcon, { backgroundColor: app.color + "18" }]}>
                      <MaterialCommunityIcons name={app.icon as any} size={24} color={app.color} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.ottName, { color: colors.text }]}>{app.name}</Text>
                      <Text style={[styles.ottDesc, { color: colors.textSecondary }]} numberOfLines={1}>{app.description}</Text>
                    </View>
                    <View style={{ alignItems: "flex-end" }}>
                      <Text style={[styles.ottPrice, { color: colors.tint }]}>Rs.{app.price}</Text>
                      <Text style={{ fontSize: 10, fontFamily: "Inter_400Regular", color: colors.textSecondary, marginTop: 2 }}>
                        {app.durationMonths && parseInt(app.durationMonths) > 0 ? `${app.durationMonths} mo` : ""}{app.durationYear && parseInt(app.durationYear) > 0 ? `${app.durationMonths && parseInt(app.durationMonths) > 0 ? " / " : ""}${app.durationYear} yr` : ""}
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.ottActions, { borderTopColor: colors.border }]}>
                    <Pressable style={[styles.ottActionBtn, { backgroundColor: colors.tint + "12" }]} onPress={() => openOttModal(app)}>
                      <Ionicons name="create-outline" size={16} color={colors.tint} />
                      <Text style={[styles.ottActionText, { color: colors.tint }]}>Edit</Text>
                    </Pressable>
                    <Pressable style={[styles.ottActionBtn, { backgroundColor: colors.error + "12" }]} onPress={() => confirmDelete("ott", app.id, app.name)}>
                      <Ionicons name="trash-outline" size={16} color={colors.error} />
                      <Text style={[styles.ottActionText, { color: colors.error }]}>Delete</Text>
                    </Pressable>
                  </View>
                </View>
              ))
            )}
          </>
        )}

        {activeTab === "bookings" && (
          <>
            <View style={styles.sectionRow}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Bookings ({bookings.length})</Text>
              {bookings.length > 0 && (
                <Pressable style={[styles.clearAllBtn, { backgroundColor: colors.error + "12" }]} onPress={() => handleClearAll("bookings")}>
                  <Ionicons name="trash-outline" size={14} color={colors.error} />
                  <Text style={[styles.clearAllText, { color: colors.error }]}>Clear All</Text>
                </Pressable>
              )}
            </View>
            {bookings.length === 0 ? (
              <EmptyState icon="calendar-outline" text="No bookings yet" colors={colors} />
            ) : (
              bookings.map((b) => (
                <View key={b.id} style={[styles.listCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View style={styles.listCardTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.listName, { color: colors.text }]}>{b.name}</Text>
                      <Text style={[styles.listSub, { color: colors.textSecondary }]}>{b.email}</Text>
                    </View>
                    <Pressable onPress={() => confirmDelete("booking", b.id, b.name)} hitSlop={8}>
                      <Ionicons name="close-circle" size={22} color={colors.error + "70"} />
                    </Pressable>
                  </View>
                  <Text style={[styles.listDate, { color: colors.textSecondary }]}>{formatDate(b.createdAt)}</Text>
                  <View style={[styles.divider, { backgroundColor: colors.border }]} />
                  <Text style={[styles.reqLabel, { color: colors.tint }]}>Requirement</Text>
                  <Text style={[styles.reqText, { color: colors.text }]}>{b.requirement}</Text>
                </View>
              ))
            )}
          </>
        )}

        {activeTab === "messages" && (
          <>
            <View style={styles.sectionRow}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Premium Orders ({subRequests.length})</Text>
              {subRequests.length > 0 && (
                <Pressable style={[styles.clearAllBtn, { backgroundColor: colors.error + "12" }]} onPress={() => handleClearAll("subscriptions")}>
                  <Ionicons name="trash-outline" size={14} color={colors.error} />
                  <Text style={[styles.clearAllText, { color: colors.error }]}>Clear All</Text>
                </Pressable>
              )}
            </View>
            {subRequests.length === 0 ? (
              <EmptyState icon="diamond-outline" text="No premium orders yet" colors={colors} />
            ) : (
              subRequests.map((sr) => (
                <View key={sr.id} style={[styles.listCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View style={styles.listCardTop}>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                        <Ionicons name="diamond" size={14} color="#F97316" />
                        <Text style={[styles.listName, { color: colors.text }]}>{sr.appName}</Text>
                      </View>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 }}>
                        <Ionicons name="person-outline" size={12} color={colors.textSecondary} />
                        <Text style={[styles.listSub, { color: colors.textSecondary, marginTop: 0 }]}>{sr.userName}</Text>
                      </View>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 3 }}>
                        <Ionicons name="mail-outline" size={12} color={colors.textSecondary} />
                        <Text style={[styles.listSub, { color: colors.textSecondary, marginTop: 0 }]}>{sr.userEmail}</Text>
                      </View>
                    </View>
                    <Pressable onPress={() => confirmDelete("subscription", sr.id, sr.appName)} hitSlop={8}>
                      <Ionicons name="close-circle" size={22} color={colors.error + "70"} />
                    </Pressable>
                  </View>
                  <Text style={[styles.listDate, { color: colors.textSecondary }]}>{formatDate(sr.createdAt)}</Text>
                </View>
              ))
            )}
          </>
        )}

        {activeTab === "users" && (
          <>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Registered Users ({users.length})</Text>
            {users.length === 0 ? (
              <EmptyState icon="people-outline" text="No registered users yet" colors={colors} />
            ) : (
              users.map((u) => (
                <View key={u.id} style={[styles.listCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View style={styles.userRow}>
                    <View style={[styles.userAvatar, { backgroundColor: colors.tint }]}>
                      <Text style={styles.userAvatarText}>{u.name.charAt(0).toUpperCase()}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.listName, { color: colors.text }]}>{u.name}</Text>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 3 }}>
                        <Ionicons name="mail-outline" size={12} color={colors.textSecondary} />
                        <Text style={[styles.listSub, { color: colors.textSecondary, marginTop: 0 }]}>{u.email}</Text>
                      </View>
                      {!!u.phone && (
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 3 }}>
                          <Ionicons name="call-outline" size={12} color={colors.textSecondary} />
                          <Text style={[styles.listSub, { color: colors.textSecondary, marginTop: 0 }]}>{u.phone}</Text>
                        </View>
                      )}
                    </View>
                    <Pressable onPress={() => confirmDelete("user", u.id, u.name)} hitSlop={8}>
                      <Ionicons name="close-circle" size={22} color={colors.error + "70"} />
                    </Pressable>
                  </View>
                </View>
              ))
            )}
          </>
        )}

        {activeTab === "chats" && (
          <>
            <View style={styles.sectionRow}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Chats ({adminChats.length})</Text>
            </View>
            {adminChats.length === 0 ? (
              <EmptyState icon="chatbubbles-outline" text="No chats yet" colors={colors} />
            ) : (
              adminChats.map((chat: any) => (
                <View key={chat.chatId} style={[styles.listCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View style={styles.listCardTop}>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 }}>
                        <Text style={[styles.listName, { color: colors.text }]}>{chat.userName}</Text>
                        {(chat.unreadAdmin || 0) > 0 && (
                          <View style={{ backgroundColor: colors.tint, width: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center" }}>
                            <Text style={{ color: "#FFF", fontSize: 11, fontFamily: "Inter_700Bold" }}>{chat.unreadAdmin}</Text>
                          </View>
                        )}
                      </View>
                      <Text style={[styles.listSub, { color: colors.textSecondary }]}>{chat.issueCategory} - {chat.issueType}</Text>
                    </View>
                    <View style={{ alignItems: "flex-end" }}>
                      <View style={{
                        flexDirection: "row", alignItems: "center", gap: 4,
                        backgroundColor: chat.status === "open" ? colors.success + "18" : colors.textSecondary + "18",
                        paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10,
                      }}>
                        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: chat.status === "open" ? colors.success : colors.textSecondary }} />
                        <Text style={{ fontSize: 11, fontFamily: "Inter_500Medium", color: chat.status === "open" ? colors.success : colors.textSecondary }}>{chat.status}</Text>
                      </View>
                    </View>
                  </View>
                  <Text style={[styles.listDate, { color: colors.textSecondary }]}>{formatDate(chat.createdAt)}</Text>
                  <View style={[styles.divider, { backgroundColor: colors.border }]} />
                  <Text style={[styles.reqLabel, { color: colors.textSecondary }]}>Last Message</Text>
                  <Text style={[styles.reqText, { color: colors.text }]} numberOfLines={2}>{chat.lastMessage}</Text>
                  <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
                    <Pressable
                      style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 10, borderRadius: 10, backgroundColor: colors.tint + "12" }}
                      onPress={() => { router.push(`/admin-chat?chatId=${chat.chatId}`); }}
                    >
                      <Ionicons name="chatbubble-outline" size={16} color={colors.tint} />
                      <Text style={{ fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.tint }}>Reply</Text>
                    </Pressable>
                    <Pressable
                      style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 10, borderRadius: 10, backgroundColor: (chat.status === "open" ? colors.success : colors.warning) + "12" }}
                      onPress={async () => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                        try {
                          await Chats.updateStatus(chat.chatId, chat.status === "open" ? "resolved" : "open");
                          await loadData();
                        } catch {}
                      }}
                    >
                      <Ionicons name={chat.status === "open" ? "checkmark-circle-outline" : "refresh-outline"} size={16} color={chat.status === "open" ? colors.success : colors.warning} />
                      <Text style={{ fontSize: 13, fontFamily: "Inter_600SemiBold", color: chat.status === "open" ? colors.success : colors.warning }}>{chat.status === "open" ? "Resolve" : "Reopen"}</Text>
                    </Pressable>
                    <Pressable
                      style={{ paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10, backgroundColor: colors.error + "12" }}
                      onPress={() => confirmDelete("chat", chat.chatId, chat.userName)}
                    >
                      <Ionicons name="trash-outline" size={16} color={colors.error} />
                    </Pressable>
                  </View>
                </View>
              ))
            )}
          </>
        )}

        {activeTab === "orders" && (
          <>
            <View style={styles.sectionRow}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Orders ({allOrders.length})</Text>
            </View>
            {allOrders.length === 0 ? (
              <EmptyState icon="bag-outline" text="No orders yet" colors={colors} />
            ) : (
              allOrders.map((order: any) => {
                const statusConfig: Record<string, { label: string; color: string; bg: string }> = {
                  pending: { label: "Pending", color: "#F59E0B", bg: "rgba(245,158,11,0.15)" },
                  in_progress: { label: "In Progress", color: "#3B82F6", bg: "rgba(59,130,246,0.15)" },
                  completed: { label: "Completed", color: "#10B981", bg: "rgba(16,185,129,0.15)" },
                  cancelled: { label: "Cancelled", color: "#EF4444", bg: "rgba(239,68,68,0.15)" },
                };
                const st = statusConfig[order.status] || statusConfig.pending;
                return (
                  <View key={order.id} style={[styles.listCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <View style={styles.listCardTop}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.listName, { color: colors.text }]}>{order.service_name}</Text>
                        <Text style={[styles.listSub, { color: colors.textSecondary }]}>{order.plan}</Text>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 }}>
                          <Ionicons name="person-outline" size={12} color={colors.textSecondary} />
                          <Text style={[styles.listSub, { color: colors.textSecondary, marginTop: 0 }]}>{order.user_name}</Text>
                        </View>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 3 }}>
                          <Ionicons name="mail-outline" size={12} color={colors.textSecondary} />
                          <Text style={[styles.listSub, { color: colors.textSecondary, marginTop: 0 }]}>{order.user_email}</Text>
                        </View>
                      </View>
                      <View style={{ alignItems: "flex-end", gap: 6 }}>
                        <Text style={[styles.ottPrice, { color: colors.tint }]}>Rs.{order.price}</Text>
                        <View style={{ backgroundColor: st.bg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 }}>
                          <Text style={{ fontSize: 11, fontFamily: "Inter_600SemiBold", color: st.color }}>{st.label}</Text>
                        </View>
                      </View>
                    </View>
                    <Text style={[styles.listDate, { color: colors.textSecondary }]}>{formatDate(order.created_at)}</Text>
                    <View style={[styles.divider, { backgroundColor: colors.border }]} />
                    <Text style={[styles.reqLabel, { color: colors.textSecondary }]}>Change Status</Text>
                    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
                      {[
                        { key: "pending", label: "Pending", color: "#F59E0B" },
                        { key: "in_progress", label: "In Progress", color: "#3B82F6" },
                        { key: "completed", label: "Completed", color: "#10B981" },
                        { key: "cancelled", label: "Cancelled", color: "#EF4444" },
                      ].map((s) => (
                        <Pressable
                          key={s.key}
                          style={{
                            flexDirection: "row", alignItems: "center", gap: 4,
                            paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8,
                            backgroundColor: order.status === s.key ? s.color + "25" : colors.surfaceSecondary,
                            borderWidth: order.status === s.key ? 1 : 0,
                            borderColor: s.color,
                          }}
                          onPress={() => {
                            if (order.status !== s.key) handleStatusChange(order.id, s.key);
                          }}
                        >
                          {order.status === s.key && <Ionicons name="checkmark-circle" size={14} color={s.color} />}
                          <Text style={{ fontSize: 12, fontFamily: order.status === s.key ? "Inter_600SemiBold" : "Inter_400Regular", color: order.status === s.key ? s.color : colors.textSecondary }}>{s.label}</Text>
                        </Pressable>
                      ))}
                    </View>
                    <View style={[styles.divider, { backgroundColor: colors.border, marginTop: 10 }]} />
                    <Pressable
                      style={{
                        flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
                        paddingVertical: 10, paddingHorizontal: 16, borderRadius: 10,
                        backgroundColor: colors.tint + "15", marginTop: 4,
                      }}
                      onPress={() => handleChatWithUser(order)}
                    >
                      <Ionicons name="chatbubble-ellipses-outline" size={18} color={colors.tint} />
                      <Text style={{ fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.tint }}>Chat with {order.user_name || "User"}</Text>
                    </Pressable>
                  </View>
                );
              })
            )}
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      <Modal visible={deleteModalVisible} transparent animationType="fade" onRequestClose={() => setDeleteModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: colors.card }]}>
            <View style={[styles.modalIconCircle, { backgroundColor: colors.error + "15" }]}>
              <Ionicons name="trash-outline" size={28} color={colors.error} />
            </View>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Delete {deleteTarget?.type}?</Text>
            <Text style={[styles.modalDesc, { color: colors.textSecondary }]}>
              "{deleteTarget?.name}" will be permanently removed.
            </Text>
            <View style={styles.modalBtns}>
              <Pressable style={[styles.modalBtn, { backgroundColor: colors.surfaceSecondary }]} onPress={() => setDeleteModalVisible(false)}>
                <Text style={[styles.modalBtnText, { color: colors.textSecondary }]}>Cancel</Text>
              </Pressable>
              <Pressable style={[styles.modalBtn, { backgroundColor: colors.error }]} onPress={executeDelete}>
                <Text style={[styles.modalBtnText, { color: "#FFF" }]}>Delete</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={ottModalVisible} transparent animationType="slide" onRequestClose={() => setOttModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.ottModalBox, { backgroundColor: colors.card }]}>
            <View style={styles.ottModalHeader}>
              <Text style={[styles.ottModalTitle, { color: colors.text }]}>{editingOtt ? "Edit App" : "Add New App"}</Text>
              <Pressable onPress={() => setOttModalVisible(false)} hitSlop={12}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 16 }}>
              <View>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>App Name *</Text>
                <TextInput
                  style={[styles.formInput, { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text }]}
                  placeholder="e.g. Netflix"
                  placeholderTextColor={colors.placeholder}
                  value={ottForm.name}
                  onChangeText={(t) => setOttForm((p) => ({ ...p, name: t }))}
                />
              </View>

              <View>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Description</Text>
                <TextInput
                  style={[styles.formInput, styles.formTextarea, { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text }]}
                  placeholder="Brief description of the app"
                  placeholderTextColor={colors.placeholder}
                  value={ottForm.description}
                  onChangeText={(t) => setOttForm((p) => ({ ...p, description: t }))}
                  multiline
                  numberOfLines={3}
                />
              </View>

              <View>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Price (Rs.) *</Text>
                <TextInput
                  style={[styles.formInput, { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text }]}
                  placeholder="e.g. 199"
                  placeholderTextColor={colors.placeholder}
                  value={ottForm.price}
                  onChangeText={(t) => setOttForm((p) => ({ ...p, price: t }))}
                  keyboardType="numeric"
                />
              </View>

              <View style={{ flexDirection: "row", gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Duration (Months)</Text>
                  <TextInput
                    style={[styles.formInput, { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text }]}
                    placeholder="e.g. 1"
                    placeholderTextColor={colors.placeholder}
                    value={ottForm.durationMonths}
                    onChangeText={(t) => setOttForm((p) => ({ ...p, durationMonths: t }))}
                    keyboardType="numeric"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Duration (Year)</Text>
                  <TextInput
                    style={[styles.formInput, { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text }]}
                    placeholder="e.g. 1"
                    placeholderTextColor={colors.placeholder}
                    value={ottForm.durationYear}
                    onChangeText={(t) => setOttForm((p) => ({ ...p, durationYear: t }))}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <View>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Icon</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.iconPicker}>
                  {ICON_OPTIONS.map((ic) => (
                    <Pressable
                      key={ic}
                      style={[styles.iconOption, ottForm.icon === ic && { backgroundColor: colors.tint + "20", borderColor: colors.tint }]}
                      onPress={() => setOttForm((p) => ({ ...p, icon: ic }))}
                    >
                      <MaterialCommunityIcons name={ic as any} size={22} color={ottForm.icon === ic ? colors.tint : colors.textSecondary} />
                    </Pressable>
                  ))}
                </ScrollView>
              </View>

              <View>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Color</Text>
                <View style={styles.colorPicker}>
                  {COLOR_OPTIONS.map((c) => (
                    <Pressable
                      key={c}
                      style={[styles.colorOption, { backgroundColor: c }, ottForm.color === c && styles.colorSelected]}
                      onPress={() => setOttForm((p) => ({ ...p, color: c }))}
                    >
                      {ottForm.color === c && <Ionicons name="checkmark" size={14} color="#FFF" />}
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={[styles.previewCard, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary, marginBottom: 8 }]}>Preview</Text>
                <View style={styles.previewRow}>
                  <View style={[styles.previewIcon, { backgroundColor: ottForm.color + "18" }]}>
                    <MaterialCommunityIcons name={ottForm.icon as any} size={28} color={ottForm.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.previewName, { color: colors.text }]}>{ottForm.name || "App Name"}</Text>
                    <Text style={[styles.previewDesc, { color: colors.textSecondary }]} numberOfLines={1}>{ottForm.description || "Description"}</Text>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <Text style={[styles.previewPrice, { color: colors.tint }]}>Rs.{ottForm.price || "0"}</Text>
                    <Text style={{ fontSize: 10, fontFamily: "Inter_400Regular", color: colors.textSecondary, marginTop: 2 }}>
                      {ottForm.durationMonths && parseInt(ottForm.durationMonths) > 0 ? `${ottForm.durationMonths} mo` : ""}{ottForm.durationYear && parseInt(ottForm.durationYear) > 0 ? `${ottForm.durationMonths && parseInt(ottForm.durationMonths) > 0 ? " / " : ""}${ottForm.durationYear} yr` : ""}
                    </Text>
                  </View>
                </View>
              </View>
            </ScrollView>

            <View style={styles.ottModalBtns}>
              <Pressable style={[styles.ottModalBtn, { backgroundColor: colors.surfaceSecondary }]} onPress={() => setOttModalVisible(false)}>
                <Text style={[styles.ottModalBtnText, { color: colors.textSecondary }]}>Cancel</Text>
              </Pressable>
              <Pressable style={[styles.ottModalBtn, { backgroundColor: colors.tint }]} onPress={handleSaveOtt}>
                <Ionicons name={editingOtt ? "checkmark" : "add"} size={18} color="#FFF" />
                <Text style={[styles.ottModalBtnText, { color: "#FFF" }]}>{editingOtt ? "Update" : "Add App"}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function EmptyState({ icon, text, colors }: { icon: any; text: string; colors: any }) {
  return (
    <View style={emptyStyles.container}>
      <Ionicons name={icon} size={40} color={colors.textSecondary + "60"} />
      <Text style={[emptyStyles.text, { color: colors.textSecondary }]}>{text}</Text>
    </View>
  );
}

const emptyStyles = StyleSheet.create({
  container: { alignItems: "center", paddingVertical: 48, gap: 10 },
  text: { fontSize: 14, fontFamily: "Inter_500Medium" },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerBar: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingBottom: 12, borderBottomWidth: 1,
    zIndex: 10,
  },
  headerTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  logoutBtn: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  tabBarContainer: { borderBottomWidth: 1, maxHeight: 52, flexShrink: 0 },
  tabBarScroll: { gap: 6, paddingHorizontal: 16, alignItems: "center", paddingVertical: 8 },
  tabItem: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 10, height: 36, flexShrink: 0 },
  tabText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  scrollContent: { paddingHorizontal: 20, paddingTop: 16 },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 20 },
  statCard: { flexBasis: "47%", flexGrow: 1, padding: 14, borderRadius: 14, alignItems: "center", gap: 4, borderWidth: 1 },
  statIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  statValue: { fontSize: 22, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 11, fontFamily: "Inter_500Medium" },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold", marginBottom: 12 },
  sectionRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  card: { borderRadius: 14, padding: 16, marginBottom: 20, gap: 12, borderWidth: 1 },
  cardRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconCircle: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  cardLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  cardHint: { fontSize: 12, fontFamily: "Inter_400Regular" },
  inputRow: { flexDirection: "row", alignItems: "center", borderRadius: 10, borderWidth: 1, paddingLeft: 12, height: 44, gap: 4 },
  inputPrefix: { fontSize: 15, fontFamily: "Inter_500Medium" },
  inputField: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular", height: 44 },
  saveBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 14, height: 34, borderRadius: 8, marginRight: 5 },
  saveBtnText: { color: "#FFF", fontSize: 13, fontFamily: "Inter_600SemiBold" },
  quickGrid: { flexDirection: "row", gap: 10, marginBottom: 20 },
  quickCard: { flex: 1, padding: 14, borderRadius: 12, alignItems: "center", gap: 6, borderWidth: 1 },
  quickLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", textAlign: "center" },
  quickCount: { fontSize: 10, fontFamily: "Inter_400Regular" },
  addBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  addBtnText: { color: "#FFF", fontSize: 13, fontFamily: "Inter_600SemiBold" },
  clearAllBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  clearAllText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  ottCard: { borderRadius: 14, marginBottom: 12, borderWidth: 1, overflow: "hidden" },
  ottCardTop: { flexDirection: "row", alignItems: "center", padding: 14, gap: 12 },
  ottIcon: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  ottName: { fontSize: 16, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  ottDesc: { fontSize: 12, fontFamily: "Inter_400Regular" },
  ottPrice: { fontSize: 15, fontFamily: "Inter_700Bold" },
  ottActions: { flexDirection: "row", gap: 8, padding: 10, borderTopWidth: 1 },
  ottActionBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 8, borderRadius: 8 },
  ottActionText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  listCard: { borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1 },
  listCardTop: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  listName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  listSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  listDate: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 6 },
  divider: { height: 1, marginVertical: 10 },
  reqLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", textTransform: "uppercase" as const, letterSpacing: 0.5, marginBottom: 4 },
  reqText: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 20 },
  userRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  userAvatar: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  userAvatarText: { color: "#FFF", fontSize: 16, fontFamily: "Inter_700Bold" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center", padding: 24 },
  modalBox: { width: "100%", maxWidth: 360, borderRadius: 20, padding: 24, alignItems: "center", gap: 12 },
  modalIconCircle: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  modalTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  modalDesc: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  modalBtns: { flexDirection: "row", gap: 10, marginTop: 8, width: "100%" },
  modalBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  modalBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  ottModalBox: { width: "100%", maxWidth: 400, maxHeight: "85%", borderRadius: 20, padding: 20 },
  ottModalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  ottModalTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  fieldLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", textTransform: "uppercase" as const, letterSpacing: 0.5, marginBottom: 6 },
  formInput: { borderRadius: 10, borderWidth: 1, paddingHorizontal: 14, height: 44, fontSize: 15, fontFamily: "Inter_400Regular" },
  formTextarea: { height: 80, paddingTop: 12, textAlignVertical: "top" as const },
  iconPicker: { gap: 8, paddingVertical: 4 },
  iconOption: { width: 44, height: 44, borderRadius: 12, borderWidth: 1.5, borderColor: "transparent", alignItems: "center", justifyContent: "center" },
  colorPicker: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  colorOption: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  colorSelected: { borderWidth: 3, borderColor: "#FFF", ...Platform.select({ web: { boxShadow: "0 0 0 2px rgba(0,0,0,0.3)" } as any, default: {} }) },
  previewCard: { borderRadius: 12, padding: 14, borderWidth: 1 },
  previewRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  previewIcon: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  previewName: { fontSize: 16, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  previewDesc: { fontSize: 12, fontFamily: "Inter_400Regular" },
  previewPrice: { fontSize: 15, fontFamily: "Inter_700Bold" },
  ottModalBtns: { flexDirection: "row", gap: 10, marginTop: 16 },
  ottModalBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 12, borderRadius: 12 },
  ottModalBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
});
