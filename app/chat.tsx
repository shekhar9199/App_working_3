import React, { useState, useEffect, useRef } from "react";
import {
  StyleSheet,
  Text,
  View,
  Pressable,
  TextInput,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withDelay,
  withTiming,
  FadeIn,
  FadeInDown,
} from "react-native-reanimated";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/useTheme";
import { Chats } from "@/lib/firestore";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface ChatMsg {
  messageId: string;
  chatId: string;
  sender: "user" | "admin";
  message: string;
  timestamp: string;
  status: "sent" | "delivered" | "seen";
}

interface ChatData {
  chatId: string;
  userId: string;
  userName: string;
  issueCategory: string;
  issueType: string;
  status: "open" | "resolved";
  lastMessage: string;
  lastMessageTime: string;
  createdAt: string;
  unreadUser: number;
}

const META_ADS_ISSUES = [
  "Leads problem",
  "Ads account ban problem",
  "Lead cost more than Rs.10",
  "Low conversions",
  "Campaign not spending",
];

const SUBSCRIPTION_ISSUES = [
  "Subscription not activated",
  "Payment issue",
  "Login issue",
  "App not working",
];

function MessageBubble({ msg, colors, isDark }: { msg: ChatMsg; colors: any; isDark: boolean }) {
  const isUser = msg.sender === "user";
  const time = new Date(msg.timestamp).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <View style={[bubbleStyles.row, isUser ? bubbleStyles.rowRight : bubbleStyles.rowLeft]}>
      {!isUser && (
        <View style={[bubbleStyles.avatar, { backgroundColor: colors.tint }]}>
          <Ionicons name="headset-outline" size={14} color="#FFF" />
        </View>
      )}
      <View
        style={[
          bubbleStyles.bubble,
          isUser
            ? { backgroundColor: colors.tint, borderBottomRightRadius: 4 }
            : {
                backgroundColor: isDark ? "#1E293B" : "#F1F5F9",
                borderBottomLeftRadius: 4,
              },
        ]}
      >
        <Text
          style={[
            bubbleStyles.text,
            { color: isUser ? "#FFF" : colors.text },
          ]}
        >
          {msg.message}
        </Text>
        <View style={bubbleStyles.meta}>
          <Text
            style={[
              bubbleStyles.time,
              { color: isUser ? "rgba(255,255,255,0.7)" : colors.textSecondary },
            ]}
          >
            {time}
          </Text>
          {isUser && (
            <Ionicons
              name={msg.status === "seen" ? "checkmark-done" : "checkmark-done-outline"}
              size={14}
              color={msg.status === "seen" ? "#A7F3D0" : "rgba(255,255,255,0.5)"}
              style={{ marginLeft: 4 }}
            />
          )}
        </View>
      </View>
    </View>
  );
}

const bubbleStyles = StyleSheet.create({
  row: { flexDirection: "row", marginVertical: 3, paddingHorizontal: 12, alignItems: "flex-end" },
  rowRight: { justifyContent: "flex-end" },
  rowLeft: { justifyContent: "flex-start" },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 6,
    marginBottom: 2,
  },
  bubble: {
    maxWidth: "75%",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
  },
  text: { fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 21 },
  meta: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", marginTop: 4 },
  time: { fontSize: 11, fontFamily: "Inter_400Regular" },
});

function CategoryButton({
  label,
  onPress,
  colors,
  isDark,
}: {
  label: string;
  onPress: () => void;
  colors: any;
  isDark: boolean;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      style={[
        catStyles.button,
        {
          backgroundColor: isDark ? "#162032" : "#F1F5F9",
          borderColor: isDark ? "#334155" : "#E2E8F0",
        },
        animStyle,
      ]}
      onPressIn={() => {
        scale.value = withSpring(0.96);
      }}
      onPressOut={() => {
        scale.value = withSpring(1);
      }}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
    >
      <Text style={[catStyles.buttonText, { color: colors.text }]}>{label}</Text>
      <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
    </AnimatedPressable>
  );
}

function SupportCard({
  gradientColors,
  glowColor,
  icon,
  title,
  badge,
  previews,
  buttonLabel,
  onPress,
  delay,
  isDark,
}: {
  gradientColors: [string, string, string];
  glowColor: string;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  badge: string;
  previews: string[];
  buttonLabel: string;
  onPress: () => void;
  delay: number;
  isDark: boolean;
}) {
  const scale = useSharedValue(1);
  const cardAnim = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View entering={FadeInDown.delay(delay).duration(500).springify()}>
      <AnimatedPressable
        style={[cardStyles.wrapper, cardAnim]}
        onPressIn={() => { scale.value = withSpring(0.97, { damping: 15 }); }}
        onPressOut={() => { scale.value = withSpring(1, { damping: 15 }); }}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          onPress();
        }}
      >
        <LinearGradient
          colors={isDark ? [gradientColors[0] + "30", gradientColors[1] + "15", "transparent"] : [gradientColors[0] + "18", gradientColors[1] + "08", "transparent"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[cardStyles.card, { borderColor: isDark ? gradientColors[0] + "35" : gradientColors[0] + "25" }]}
        >
          <View style={cardStyles.cardTop}>
            <View style={[cardStyles.glowWrap]}>
              <View style={[cardStyles.glow, { backgroundColor: glowColor + "25" }]} />
              <View style={[cardStyles.iconCircle, { backgroundColor: glowColor + "20" }]}>
                <Ionicons name={icon} size={24} color={glowColor} />
              </View>
            </View>
            <View style={[cardStyles.badge, { backgroundColor: glowColor + "18" }]}>
              <Text style={[cardStyles.badgeText, { color: glowColor }]}>{badge}</Text>
            </View>
          </View>

          <Text style={[cardStyles.title, { color: isDark ? "#F8FAFC" : "#0F172A" }]}>{title}</Text>

          <View style={cardStyles.previewList}>
            {previews.map((p, i) => (
              <View key={i} style={cardStyles.previewRow}>
                <View style={[cardStyles.previewDot, { backgroundColor: glowColor }]} />
                <Text style={[cardStyles.previewText, { color: isDark ? "#94A3B8" : "#64748B" }]}>{p}</Text>
              </View>
            ))}
          </View>

          <LinearGradient
            colors={gradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={cardStyles.ctaBtn}
          >
            <Text style={cardStyles.ctaText}>{buttonLabel}</Text>
            <Ionicons name="arrow-forward" size={18} color="#FFF" />
          </LinearGradient>
        </LinearGradient>
      </AnimatedPressable>
    </Animated.View>
  );
}

const cardStyles = StyleSheet.create({
  wrapper: { marginBottom: 16 },
  card: {
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    overflow: "hidden",
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  glowWrap: { position: "relative" },
  glow: {
    position: "absolute",
    width: 56,
    height: 56,
    borderRadius: 28,
    top: -8,
    left: -8,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  badgeText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.3,
  },
  title: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    marginBottom: 14,
    lineHeight: 26,
  },
  previewList: { gap: 8, marginBottom: 18 },
  previewRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  previewDot: { width: 5, height: 5, borderRadius: 3 },
  previewText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  ctaBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
  },
  ctaText: {
    color: "#FFF",
    fontSize: 15,
    fontFamily: "Inter_700Bold",
  },
});

const catStyles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
  },
  buttonText: { fontSize: 15, fontFamily: "Inter_500Medium", flex: 1 },
});

export default function ChatScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ orderChat?: string; orderId?: string; orderService?: string; orderPlan?: string }>();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  const [phase, setPhase] = useState<"category" | "chat" | "history">("history");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [otherText, setOtherText] = useState("");
  const [showOtherInput, setShowOtherInput] = useState(false);

  const [chatId, setChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [inputText, setInputText] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [userChats, setUserChats] = useState<ChatData[]>([]);
  const [isOnline] = useState(true);

  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    const unsub = Chats.onUserChatsSnapshot(user.id, (data) => {
      setUserChats(data);
      setLoading(false);
    });
    return () => unsub();
  }, [user]);

  useEffect(() => {
    if (params.orderChat === "true" && params.orderService && user && !chatId) {
      const category = params.orderService.includes("Meta") ? "Meta Ads Problems" : "Premium App Subscription";
      const issueType = `Order #${params.orderId} - ${params.orderPlan}`;
      startChat(category, issueType);
    }
  }, [params.orderChat, user]);

  useEffect(() => {
    if (!chatId) return;
    const unsub = Chats.onMessagesSnapshot(chatId, (data) => {
      setMessages(data);
      Chats.markRead(chatId, "user").catch(() => {});
    });
    return () => unsub();
  }, [chatId]);

  async function startChat(category: string, issueType: string) {
    if (!user) return;
    setSending(true);
    try {
      const data = await Chats.create(user.id, user.name, category, issueType);
      setChatId(data.chat.chatId);
      setMessages(data.messages);
      setPhase("chat");
    } catch {
    } finally {
      setSending(false);
    }
  }

  async function sendMessage() {
    if (!inputText.trim() || !chatId || sending) return;
    const text = inputText.trim();
    setInputText("");
    setSending(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const msg = await Chats.sendMessage(chatId, "user", text);
      setMessages((prev) => [...prev, msg]);
    } catch {}
    setSending(false);
  }

  function handleCategorySelect(category: string) {
    setSelectedCategory(category);
    setShowOtherInput(false);
    setOtherText("");
  }

  function handleIssueSelect(issue: string) {
    if (issue === "Other problem") {
      setShowOtherInput(true);
    } else {
      startChat(selectedCategory, issue);
    }
  }

  function handleOtherSubmit() {
    if (otherText.trim()) {
      startChat(selectedCategory, otherText.trim());
    }
  }

  function openExistingChat(chat: ChatData) {
    setChatId(chat.chatId);
    setPhase("chat");
  }

  function renderCategorySelection() {
    if (selectedCategory && !showOtherInput) {
      const issues =
        selectedCategory === "Meta Ads Problems"
          ? META_ADS_ISSUES
          : SUBSCRIPTION_ISSUES;
      return (
        <Animated.View entering={FadeIn.duration(300)} style={selectStyles.container}>
          <Pressable
            style={selectStyles.backRow}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setSelectedCategory("");
            }}
          >
            <Ionicons name="arrow-back" size={20} color={colors.tint} />
            <Text style={[selectStyles.backText, { color: colors.tint }]}>Back</Text>
          </Pressable>

          <View
            style={[
              selectStyles.sectionCard,
              { backgroundColor: isDark ? "#162032" : "#FFF", borderColor: colors.border },
            ]}
          >
            <View style={selectStyles.sectionHeader}>
              <Ionicons
                name={selectedCategory === "Meta Ads Problems" ? "megaphone-outline" : "diamond-outline"}
                size={20}
                color={colors.tint}
              />
              <Text style={[selectStyles.sectionTitle, { color: colors.text }]}>
                {selectedCategory}
              </Text>
            </View>
            <Text style={[selectStyles.sectionSub, { color: colors.textSecondary }]}>
              Select your specific issue
            </Text>
            {issues.map((issue) => (
              <CategoryButton
                key={issue}
                label={issue}
                onPress={() => handleIssueSelect(issue)}
                colors={colors}
                isDark={isDark}
              />
            ))}
            <CategoryButton
              label="Other problem"
              onPress={() => handleIssueSelect("Other problem")}
              colors={colors}
              isDark={isDark}
            />
          </View>
        </Animated.View>
      );
    }

    if (showOtherInput) {
      return (
        <Animated.View entering={FadeIn.duration(300)} style={selectStyles.container}>
          <Pressable
            style={selectStyles.backRow}
            onPress={() => {
              setShowOtherInput(false);
            }}
          >
            <Ionicons name="arrow-back" size={20} color={colors.tint} />
            <Text style={[selectStyles.backText, { color: colors.tint }]}>Back</Text>
          </Pressable>

          <View
            style={[
              selectStyles.sectionCard,
              { backgroundColor: isDark ? "#162032" : "#FFF", borderColor: colors.border },
            ]}
          >
            <Text style={[selectStyles.sectionTitle, { color: colors.text, marginBottom: 12 }]}>
              Describe your issue
            </Text>
            <TextInput
              style={[
                selectStyles.otherInput,
                {
                  backgroundColor: colors.inputBg,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
              placeholder="Type your issue here..."
              placeholderTextColor={colors.placeholder}
              value={otherText}
              onChangeText={setOtherText}
              multiline
              numberOfLines={3}
            />
            <Pressable
              style={[
                selectStyles.submitBtn,
                {
                  backgroundColor: otherText.trim() ? colors.tint : colors.border,
                },
              ]}
              onPress={handleOtherSubmit}
              disabled={!otherText.trim()}
            >
              <Text style={selectStyles.submitText}>Start Chat</Text>
              <Ionicons name="arrow-forward" size={18} color="#FFF" />
            </Pressable>
          </View>
        </Animated.View>
      );
    }

    return (
      <View style={selectStyles.container}>
        <Animated.View entering={FadeInDown.duration(400)} style={selectStyles.welcomeBox}>
          <View style={[selectStyles.welcomeIcon, { backgroundColor: colors.tint + "18" }]}>
            <Ionicons name="chatbubbles-outline" size={32} color={colors.tint} />
          </View>
          <Text style={[selectStyles.welcomeTitle, { color: colors.text }]}>
            Ask Your Question
          </Text>
          <Text style={[selectStyles.welcomeSub, { color: colors.textSecondary }]}>
            Choose a support category below to get started with our team
          </Text>
        </Animated.View>

        <SupportCard
          gradientColors={["#0D9488", "#14B8A6", "#2DD4BF"]}
          glowColor="#0D9488"
          icon="megaphone-outline"
          title="Meta Ads Problems"
          badge="Marketing Support"
          previews={["Leads not generating or too expensive", "Ad account banned or restricted", "Campaign not spending budget"]}
          buttonLabel="Start Meta Ads Support"
          onPress={() => handleCategorySelect("Meta Ads Problems")}
          delay={100}
          isDark={isDark}
        />

        <SupportCard
          gradientColors={["#F97316", "#FB923C", "#FDBA74"]}
          glowColor="#F97316"
          icon="diamond-outline"
          title="Premium Subscription"
          badge="Subscription Help"
          previews={["Subscription activation issues", "Payment or billing problems", "App login or access errors"]}
          buttonLabel="Start Subscription Support"
          onPress={() => handleCategorySelect("Premium App Subscription")}
          delay={250}
          isDark={isDark}
        />
      </View>
    );
  }

  function renderHistory() {
    if (loading) {
      return (
        <View style={histStyles.center}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      );
    }

    return (
      <View style={{ flex: 1 }}>
        <Animated.View entering={FadeInDown.duration(400)} style={selectStyles.welcomeBox}>
          <View style={[selectStyles.welcomeIcon, { backgroundColor: colors.tint + "18" }]}>
            <Ionicons name="chatbubbles-outline" size={32} color={colors.tint} />
          </View>
          <Text style={[selectStyles.welcomeTitle, { color: colors.text }]}>
            Support Chat
          </Text>
          <Text style={[selectStyles.welcomeSub, { color: colors.textSecondary }]}>
            Chat with our team for quick help
          </Text>
        </Animated.View>

        {userChats.length > 0 && (
          <Animated.View entering={FadeInDown.delay(100).duration(400)} style={{ paddingHorizontal: 16 }}>
            <Text
              style={[
                histStyles.sectionLabel,
                { color: colors.textSecondary },
              ]}
            >
              Recent Conversations
            </Text>
            {userChats.map((chat) => (
              <Pressable
                key={chat.chatId}
                style={[
                  histStyles.chatItem,
                  {
                    backgroundColor: isDark ? "#162032" : "#FFF",
                    borderColor: colors.border,
                  },
                ]}
                onPress={() => openExistingChat(chat)}
              >
                <View style={[histStyles.chatIcon, { backgroundColor: chat.issueCategory.includes("Meta") ? "#F9731618" : "#8B5CF618" }]}>
                  <Ionicons
                    name={chat.issueCategory.includes("Meta") ? "megaphone-outline" : "diamond-outline"}
                    size={18}
                    color={chat.issueCategory.includes("Meta") ? "#F97316" : "#8B5CF6"}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={histStyles.chatTopRow}>
                    <Text
                      style={[histStyles.chatTitle, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {chat.issueType}
                    </Text>
                    <View
                      style={[
                        histStyles.statusBadge,
                        {
                          backgroundColor:
                            chat.status === "open"
                              ? colors.success + "18"
                              : colors.textSecondary + "18",
                        },
                      ]}
                    >
                      <View
                        style={[
                          histStyles.statusDot,
                          {
                            backgroundColor:
                              chat.status === "open"
                                ? colors.success
                                : colors.textSecondary,
                          },
                        ]}
                      />
                      <Text
                        style={[
                          histStyles.statusText,
                          {
                            color:
                              chat.status === "open"
                                ? colors.success
                                : colors.textSecondary,
                          },
                        ]}
                      >
                        {chat.status}
                      </Text>
                    </View>
                  </View>
                  <Text
                    style={[histStyles.chatPreview, { color: colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    Issue: {chat.issueCategory} - {chat.issueType}
                  </Text>
                </View>
                {(chat.unreadUser || 0) > 0 && (
                  <View style={[histStyles.unread, { backgroundColor: colors.tint }]}>
                    <Text style={histStyles.unreadText}>{chat.unreadUser}</Text>
                  </View>
                )}
              </Pressable>
            ))}
          </Animated.View>
        )}

        <Animated.View entering={FadeInDown.delay(200).duration(400)} style={{ paddingHorizontal: 16, marginTop: 20 }}>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              setPhase("category");
            }}
          >
            <LinearGradient
              colors={["#0D9488", "#14B8A6", "#2DD4BF"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={histStyles.newChatBtn}
            >
              <Ionicons name="add-circle-outline" size={22} color="#FFF" />
              <Text style={histStyles.newChatText}>Chat With Us</Text>
            </LinearGradient>
          </Pressable>
        </Animated.View>
      </View>
    );
  }

  function renderChat() {
    const reversedMessages = [...messages].reverse();

    return (
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
      >
        <FlatList
          ref={flatListRef}
          data={reversedMessages}
          keyExtractor={(item) => item.messageId}
          renderItem={({ item }) => (
            <MessageBubble msg={item} colors={colors} isDark={isDark} />
          )}
          inverted
          contentContainerStyle={{ paddingVertical: 12 }}
          showsVerticalScrollIndicator={false}
        />

        <View
          style={[
            chatInputStyles.container,
            {
              backgroundColor: isDark ? "#0F172A" : "#FFF",
              borderTopColor: colors.border,
              paddingBottom: Math.max(bottomPadding, 8),
            },
          ]}
        >
          <View
            style={[
              chatInputStyles.inputWrapper,
              { backgroundColor: colors.inputBg, borderColor: colors.border },
            ]}
          >
            <TextInput
              style={[chatInputStyles.input, { color: colors.text }]}
              placeholder="Type a message..."
              placeholderTextColor={colors.placeholder}
              value={inputText}
              onChangeText={setInputText}
              multiline
              maxLength={1000}
            />
          </View>
          <Pressable
            style={[
              chatInputStyles.sendBtn,
              {
                backgroundColor:
                  inputText.trim() ? colors.tint : colors.border,
              },
            ]}
            onPress={sendMessage}
            disabled={!inputText.trim() || sending}
          >
            {sending ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <Ionicons name="send" size={18} color="#FFF" />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: topPadding + 8,
            backgroundColor: isDark ? "#0F172A" : "#FFF",
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            if (phase === "chat") {
              setChatId(null);
              setMessages([]);
              setPhase("history");
            } else if (phase === "category") {
              if (selectedCategory) {
                setSelectedCategory("");
                setShowOtherInput(false);
              } else {
                setPhase("history");
              }
            } else {
              router.back();
            }
          }}
          hitSlop={12}
        >
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>

        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            {phase === "chat" ? "Admin Support" : "Support"}
          </Text>
          {phase === "chat" && (
            <View style={styles.onlineRow}>
              <View
                style={[
                  styles.onlineDot,
                  { backgroundColor: isOnline ? "#22C55E" : "#94A3B8" },
                ]}
              />
              <Text
                style={[
                  styles.onlineText,
                  { color: isOnline ? "#22C55E" : colors.textSecondary },
                ]}
              >
                {isOnline ? "Online" : "Offline"}
              </Text>
            </View>
          )}
        </View>

        <View style={{ width: 24 }} />
      </View>

      {phase === "history" && renderHistory()}
      {phase === "category" && (
        <FlatList
          data={[]}
          renderItem={() => null}
          ListHeaderComponent={renderCategorySelection()}
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
        />
      )}
      {phase === "chat" && renderChat()}

      {sending && phase === "category" && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={colors.tint} />
          <Text style={[styles.loadingText, { color: colors.text }]}>
            Starting conversation...
          </Text>
        </View>
      )}
    </View>
  );
}

const histStyles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  sectionLabel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase" as const,
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  chatItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
  },
  chatIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  chatTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  chatTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", flex: 1, marginRight: 8 },
  chatPreview: { fontSize: 13, fontFamily: "Inter_400Regular" },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    gap: 4,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 11, fontFamily: "Inter_500Medium", textTransform: "capitalize" as const },
  unread: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
  unreadText: { color: "#FFF", fontSize: 11, fontFamily: "Inter_700Bold" },
  newChatBtn: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    paddingVertical: 16,
    borderRadius: 16,
    gap: 10,
  },
  newChatText: { color: "#FFF", fontSize: 16, fontFamily: "Inter_700Bold" },
});

const selectStyles = StyleSheet.create({
  container: { paddingHorizontal: 16, paddingTop: 4 },
  welcomeBox: { alignItems: "center", paddingVertical: 24, paddingHorizontal: 16 },
  welcomeIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  welcomeTitle: { fontSize: 24, fontFamily: "Inter_700Bold", marginBottom: 8, letterSpacing: -0.3 },
  welcomeSub: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 21,
    maxWidth: 300,
  },
  sectionCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  sectionSub: { fontSize: 13, fontFamily: "Inter_400Regular", marginBottom: 12 },
  backRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 16, paddingVertical: 4 },
  backText: { fontSize: 15, fontFamily: "Inter_500Medium" },
  otherInput: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    minHeight: 80,
    textAlignVertical: "top",
    marginBottom: 12,
  },
  submitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
  },
  submitText: { color: "#FFF", fontSize: 15, fontFamily: "Inter_600SemiBold" },
});

const chatInputStyles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    gap: 8,
  },
  inputWrapper: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 8,
    maxHeight: 120,
  },
  input: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    minHeight: 24,
    maxHeight: 100,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  headerCenter: { flex: 1 },
  headerTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  onlineRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 2 },
  onlineDot: { width: 8, height: 8, borderRadius: 4 },
  onlineText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.4)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 100,
  },
  loadingText: { marginTop: 12, fontSize: 15, fontFamily: "Inter_500Medium" },
});
