import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  Timestamp,
  writeBatch,
  onSnapshot,
} from "firebase/firestore";
import type { Unsubscribe } from "firebase/firestore";
import { db } from "./firebase";
import {
  restSetDoc,
  restGetDoc,
  restUpdateDoc,
  restDeleteDoc,
  restGetCollection,
  restQuery,
  restBatchWrite,
  useRest,
} from "./firestore-rest";

function genId() {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

export interface ChatData {
  chatId: string;
  userId: string;
  userName: string;
  issueCategory: string;
  issueType: string;
  status: "open" | "resolved";
  lastMessage: string;
  lastMessageTime: string;
  createdAt: string;
  unreadAdmin: number;
  unreadUser: number;
}

export interface ChatMessage {
  messageId: string;
  chatId: string;
  sender: "user" | "admin";
  message: string;
  timestamp: string;
  status: "sent" | "delivered" | "seen";
}

export interface OrderData {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  service_name: string;
  plan: string;
  price: string;
  status: string;
  details: string;
  created_at: string;
}

export interface NotificationData {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: string;
  order_id: string;
  read: boolean;
  created_at: string;
}

export interface OttApp {
  id: string;
  name: string;
  description: string;
  price: string;
  icon: string;
  color: string;
  durationMonths: string;
  durationYear: string;
  createdAt: string;
}

export interface Booking {
  id: string;
  serviceId: string;
  name: string;
  email: string;
  requirement: string;
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
}

export interface SubRequest {
  id: string;
  appId: string;
  appName: string;
  userName: string;
  userEmail: string;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  createdAt: string;
}

const DEFAULT_OTT_APPS: OttApp[] = [
  { id: "youtube-premium", name: "YouTube Premium", description: "Ad-free videos, background play, and YouTube Music", price: "179", icon: "youtube", color: "#FF0000", durationMonths: "1", durationYear: "", createdAt: "2026-01-01T00:00:00.000Z" },
  { id: "amazon-prime", name: "Amazon Prime Video", description: "Thousands of movies, TV shows, and originals", price: "149", icon: "movie-open-outline", color: "#00A8E1", durationMonths: "1", durationYear: "", createdAt: "2026-01-01T00:00:00.000Z" },
  { id: "sony-liv", name: "Sony LIV", description: "Live sports, original series, and entertainment", price: "99", icon: "television-play", color: "#1A1A2E", durationMonths: "1", durationYear: "", createdAt: "2026-01-01T00:00:00.000Z" },
  { id: "zee5", name: "Zee5", description: "Movies, web series, TV shows, and live TV", price: "79", icon: "play-circle-outline", color: "#8B5CF6", durationMonths: "1", durationYear: "", createdAt: "2026-01-01T00:00:00.000Z" },
];

export const Chats = {
  async create(userId: string, userName: string, issueCategory: string, issueType: string): Promise<{ chat: ChatData; messages: ChatMessage[] }> {
    const chatId = genId();
    const now = new Date().toISOString();
    const firstMessage = `Issue: ${issueCategory} - ${issueType}`;
    const messageId = genId();

    const chatData: ChatData = {
      chatId,
      userId,
      userName: userName || "User",
      issueCategory,
      issueType,
      status: "open",
      lastMessage: firstMessage,
      lastMessageTime: now,
      createdAt: now,
      unreadAdmin: 1,
      unreadUser: 0,
    };

    const msgData: ChatMessage = {
      messageId,
      chatId,
      sender: "user",
      message: firstMessage,
      timestamp: now,
      status: "delivered",
    };

    if (useRest()) {
      await restSetDoc("chats", chatId, chatData);
      await restSetDoc(`chats/${chatId}/messages`, messageId, msgData);
    } else {
      await setDoc(doc(db, "chats", chatId), chatData);
      await setDoc(doc(db, "chats", chatId, "messages", messageId), msgData);
    }

    return { chat: chatData, messages: [msgData] };
  },

  async getAll(): Promise<ChatData[]> {
    if (useRest()) {
      const results = await restQuery("chats", [], [{ field: "lastMessageTime", direction: "DESCENDING" }]);
      return results as ChatData[];
    }
    const q = query(collection(db, "chats"), orderBy("lastMessageTime", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ChatData);
  },

  async getByUser(userId: string): Promise<ChatData[]> {
    if (useRest()) {
      const results = await restQuery(
        "chats",
        [{ field: "userId", op: "EQUAL", value: userId }],
        [{ field: "lastMessageTime", direction: "DESCENDING" }]
      );
      return results as ChatData[];
    }
    const q = query(collection(db, "chats"), where("userId", "==", userId), orderBy("lastMessageTime", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ChatData);
  },

  async getById(chatId: string): Promise<ChatData | null> {
    if (useRest()) {
      const data = await restGetDoc("chats", chatId);
      return data as ChatData | null;
    }
    const snap = await getDoc(doc(db, "chats", chatId));
    return snap.exists() ? (snap.data() as ChatData) : null;
  },

  async getMessages(chatId: string): Promise<ChatMessage[]> {
    if (useRest()) {
      const results = await restQuery(
        `chats/${chatId}/messages`,
        [],
        [{ field: "timestamp", direction: "ASCENDING" }]
      );
      return results as ChatMessage[];
    }
    const q = query(collection(db, "chats", chatId, "messages"), orderBy("timestamp", "asc"));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ChatMessage);
  },

  onMessagesSnapshot(chatId: string, callback: (messages: ChatMessage[]) => void): Unsubscribe {
    if (useRest()) {
      let active = true;
      const poll = async () => {
        while (active) {
          try {
            const msgs = await Chats.getMessages(chatId);
            if (active) callback(msgs);
          } catch {}
          await new Promise((r) => setTimeout(r, 3000));
        }
      };
      poll();
      return () => { active = false; };
    }
    const q = query(collection(db, "chats", chatId, "messages"), orderBy("timestamp", "asc"));
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map((d) => d.data() as ChatMessage));
    });
  },

  onChatSnapshot(chatId: string, callback: (chat: ChatData | null) => void): Unsubscribe {
    if (useRest()) {
      let active = true;
      const poll = async () => {
        while (active) {
          try {
            const chat = await Chats.getById(chatId);
            if (active) callback(chat);
          } catch {}
          await new Promise((r) => setTimeout(r, 3000));
        }
      };
      poll();
      return () => { active = false; };
    }
    return onSnapshot(doc(db, "chats", chatId), (snap) => {
      callback(snap.exists() ? (snap.data() as ChatData) : null);
    });
  },

  onAllChatsSnapshot(callback: (chats: ChatData[]) => void): Unsubscribe {
    if (useRest()) {
      let active = true;
      const poll = async () => {
        while (active) {
          try {
            const chats = await Chats.getAll();
            if (active) callback(chats);
          } catch {}
          await new Promise((r) => setTimeout(r, 3000));
        }
      };
      poll();
      return () => { active = false; };
    }
    const q = query(collection(db, "chats"), orderBy("lastMessageTime", "desc"));
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map((d) => d.data() as ChatData));
    });
  },

  onUserChatsSnapshot(userId: string, callback: (chats: ChatData[]) => void): Unsubscribe {
    if (useRest()) {
      let active = true;
      const poll = async () => {
        while (active) {
          try {
            const chats = await Chats.getByUser(userId);
            if (active) callback(chats);
          } catch {}
          await new Promise((r) => setTimeout(r, 3000));
        }
      };
      poll();
      return () => { active = false; };
    }
    const q = query(collection(db, "chats"), where("userId", "==", userId), orderBy("lastMessageTime", "desc"));
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map((d) => d.data() as ChatData));
    });
  },

  async sendMessage(chatId: string, sender: "user" | "admin", message: string): Promise<ChatMessage> {
    const now = new Date().toISOString();
    const messageId = genId();
    const msgData: ChatMessage = {
      messageId,
      chatId,
      sender,
      message,
      timestamp: now,
      status: "delivered",
    };

    if (useRest()) {
      await restSetDoc(`chats/${chatId}/messages`, messageId, msgData);
      const chatData = await restGetDoc("chats", chatId);
      if (chatData) {
        const unreadField = sender === "user" ? "unreadAdmin" : "unreadUser";
        await restUpdateDoc("chats", chatId, {
          lastMessage: message,
          lastMessageTime: now,
          [unreadField]: (chatData[unreadField] || 0) + 1,
        });
      }
    } else {
      await setDoc(doc(db, "chats", chatId, "messages", messageId), msgData);
      const unreadField = sender === "user" ? "unreadAdmin" : "unreadUser";
      const chatRef = doc(db, "chats", chatId);
      const chatSnap = await getDoc(chatRef);
      if (chatSnap.exists()) {
        const chatData = chatSnap.data() as ChatData;
        await updateDoc(chatRef, {
          lastMessage: message,
          lastMessageTime: now,
          [unreadField]: (chatData[unreadField] || 0) + 1,
        });
      }
    }

    return msgData;
  },

  async updateStatus(chatId: string, status: "open" | "resolved"): Promise<ChatData | null> {
    if (useRest()) {
      await restUpdateDoc("chats", chatId, { status });
      return restGetDoc("chats", chatId) as Promise<ChatData | null>;
    }
    const chatRef = doc(db, "chats", chatId);
    await updateDoc(chatRef, { status });
    const snap = await getDoc(chatRef);
    return snap.exists() ? (snap.data() as ChatData) : null;
  },

  async markRead(chatId: string, role: "admin" | "user"): Promise<void> {
    if (useRest()) {
      if (role === "admin") {
        await restUpdateDoc("chats", chatId, { unreadAdmin: 0 });
      } else {
        await restUpdateDoc("chats", chatId, { unreadUser: 0 });
      }
      const senderFilter = role === "admin" ? "user" : "admin";
      const msgs = await restQuery(
        `chats/${chatId}/messages`,
        [{ field: "sender", op: "EQUAL", value: senderFilter }]
      );
      const writes = msgs
        .filter((m: any) => m.messageId)
        .map((m: any) => ({
          type: "update" as const,
          path: `chats/${chatId}/messages/${m.messageId}`,
          data: { status: "seen" },
          updateFields: ["status"],
        }));
      if (writes.length > 0) await restBatchWrite(writes);
      return;
    }
    const chatRef = doc(db, "chats", chatId);
    if (role === "admin") {
      await updateDoc(chatRef, { unreadAdmin: 0 });
    } else {
      await updateDoc(chatRef, { unreadUser: 0 });
    }
    const msgsQuery = query(
      collection(db, "chats", chatId, "messages"),
      where("sender", "==", role === "admin" ? "user" : "admin")
    );
    const snap = await getDocs(msgsQuery);
    const batch = writeBatch(db);
    snap.docs.forEach((d) => {
      batch.update(d.ref, { status: "seen" });
    });
    await batch.commit();
  },

  async deleteChat(chatId: string): Promise<void> {
    if (useRest()) {
      const msgs = await restGetCollection(`chats/${chatId}/messages`);
      const writes: any[] = msgs
        .filter((m: any) => m.messageId)
        .map((m: any) => ({
          type: "delete",
          path: `chats/${chatId}/messages/${m.messageId}`,
        }));
      writes.push({ type: "delete", path: `chats/${chatId}` });
      await restBatchWrite(writes);
      return;
    }
    const msgsSnap = await getDocs(collection(db, "chats", chatId, "messages"));
    const batch = writeBatch(db);
    msgsSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, "chats", chatId));
    await batch.commit();
  },
};

export const Orders = {
  async create(data: Omit<OrderData, "id" | "created_at" | "status">): Promise<OrderData> {
    const id = genId();
    const order: OrderData = {
      ...data,
      id,
      status: "pending",
      created_at: new Date().toISOString(),
    };
    if (useRest()) {
      await restSetDoc("orders", id, order);
    } else {
      await setDoc(doc(db, "orders", id), order);
    }
    return order;
  },

  async getAll(): Promise<OrderData[]> {
    if (useRest()) {
      const results = await restQuery("orders", [], [{ field: "created_at", direction: "DESCENDING" }]);
      return results as OrderData[];
    }
    const q = query(collection(db, "orders"), orderBy("created_at", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as OrderData);
  },

  async getByUser(userId: string): Promise<OrderData[]> {
    if (useRest()) {
      const results = await restQuery(
        "orders",
        [{ field: "user_id", op: "EQUAL", value: userId }],
        [{ field: "created_at", direction: "DESCENDING" }]
      );
      return results as OrderData[];
    }
    const q = query(collection(db, "orders"), where("user_id", "==", userId), orderBy("created_at", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as OrderData);
  },

  async updateStatus(orderId: string, status: string): Promise<OrderData | null> {
    if (useRest()) {
      await restUpdateDoc("orders", orderId, { status });
      return restGetDoc("orders", orderId) as Promise<OrderData | null>;
    }
    const orderRef = doc(db, "orders", orderId);
    await updateDoc(orderRef, { status });
    const snap = await getDoc(orderRef);
    return snap.exists() ? (snap.data() as OrderData) : null;
  },
};

export const Notifications = {
  async create(data: Omit<NotificationData, "id" | "read" | "created_at">): Promise<NotificationData> {
    const id = genId();
    const notif: NotificationData = {
      ...data,
      id,
      read: false,
      created_at: new Date().toISOString(),
    };
    if (useRest()) {
      await restSetDoc("notifications", id, notif);
    } else {
      await setDoc(doc(db, "notifications", id), notif);
    }
    return notif;
  },

  async getByUser(userId: string): Promise<NotificationData[]> {
    if (useRest()) {
      const results = await restQuery(
        "notifications",
        [{ field: "user_id", op: "EQUAL", value: userId }],
        [{ field: "created_at", direction: "DESCENDING" }],
        50
      );
      return results as NotificationData[];
    }
    const q = query(collection(db, "notifications"), where("user_id", "==", userId), orderBy("created_at", "desc"), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as NotificationData);
  },

  async markRead(notifId: string): Promise<void> {
    if (useRest()) {
      await restUpdateDoc("notifications", notifId, { read: true });
      return;
    }
    await updateDoc(doc(db, "notifications", notifId), { read: true });
  },

  async markAllRead(userId: string): Promise<void> {
    if (useRest()) {
      const unread = await restQuery(
        "notifications",
        [
          { field: "user_id", op: "EQUAL", value: userId },
          { field: "read", op: "EQUAL", value: false },
        ]
      );
      const writes = unread
        .filter((n: any) => n.id)
        .map((n: any) => ({
          type: "update" as const,
          path: `notifications/${n.id}`,
          data: { read: true },
          updateFields: ["read"],
        }));
      if (writes.length > 0) await restBatchWrite(writes);
      return;
    }
    const q = query(collection(db, "notifications"), where("user_id", "==", userId), where("read", "==", false));
    const snap = await getDocs(q);
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.update(d.ref, { read: true }));
    await batch.commit();
  },
};

export const OttApps = {
  async getAll(): Promise<OttApp[]> {
    if (useRest()) {
      const results = await restGetCollection("ottApps");
      if (results.length === 0) {
        const writes = DEFAULT_OTT_APPS.map((app) => ({
          type: "set" as const,
          path: `ottApps/${app.id}`,
          data: app,
        }));
        await restBatchWrite(writes);
        return [...DEFAULT_OTT_APPS];
      }
      return results as OttApp[];
    }
    const snap = await getDocs(collection(db, "ottApps"));
    if (snap.empty) {
      const batch = writeBatch(db);
      DEFAULT_OTT_APPS.forEach((app) => {
        batch.set(doc(db, "ottApps", app.id), app);
      });
      await batch.commit();
      return [...DEFAULT_OTT_APPS];
    }
    return snap.docs.map((d) => d.data() as OttApp);
  },

  async save(data: Omit<OttApp, "id" | "createdAt">): Promise<OttApp> {
    const id = genId();
    const app: OttApp = { ...data, id, createdAt: new Date().toISOString() };
    if (useRest()) {
      await restSetDoc("ottApps", id, app);
    } else {
      await setDoc(doc(db, "ottApps", id), app);
    }
    return app;
  },

  async update(id: string, updates: Partial<OttApp>): Promise<void> {
    if (useRest()) {
      await restUpdateDoc("ottApps", id, updates);
      return;
    }
    await updateDoc(doc(db, "ottApps", id), updates as Record<string, any>);
  },

  async remove(id: string): Promise<void> {
    if (useRest()) {
      await restDeleteDoc("ottApps", id);
      return;
    }
    await deleteDoc(doc(db, "ottApps", id));
  },
};

export const Bookings = {
  async getAll(): Promise<Booking[]> {
    if (useRest()) {
      return restGetCollection("bookings") as Promise<Booking[]>;
    }
    const snap = await getDocs(collection(db, "bookings"));
    return snap.docs.map((d) => d.data() as Booking);
  },

  async save(data: Omit<Booking, "id" | "createdAt">): Promise<Booking> {
    const id = genId();
    const booking: Booking = { ...data, id, createdAt: new Date().toISOString() };
    if (useRest()) {
      await restSetDoc("bookings", id, booking);
    } else {
      await setDoc(doc(db, "bookings", id), booking);
    }
    return booking;
  },

  async remove(id: string): Promise<void> {
    if (useRest()) {
      await restDeleteDoc("bookings", id);
      return;
    }
    await deleteDoc(doc(db, "bookings", id));
  },

  async clearAll(): Promise<void> {
    if (useRest()) {
      const all = await restGetCollection("bookings");
      const writes = all
        .filter((b: any) => b.id)
        .map((b: any) => ({ type: "delete" as const, path: `bookings/${b.id}` }));
      if (writes.length > 0) await restBatchWrite(writes);
      return;
    }
    const snap = await getDocs(collection(db, "bookings"));
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  },
};

export const Contacts = {
  async getAll(): Promise<ContactMessage[]> {
    if (useRest()) {
      return restGetCollection("contacts") as Promise<ContactMessage[]>;
    }
    const snap = await getDocs(collection(db, "contacts"));
    return snap.docs.map((d) => d.data() as ContactMessage);
  },

  async save(data: Omit<ContactMessage, "id" | "createdAt">): Promise<ContactMessage> {
    const id = genId();
    const msg: ContactMessage = { ...data, id, createdAt: new Date().toISOString() };
    if (useRest()) {
      await restSetDoc("contacts", id, msg);
    } else {
      await setDoc(doc(db, "contacts", id), msg);
    }
    return msg;
  },

  async remove(id: string): Promise<void> {
    if (useRest()) {
      await restDeleteDoc("contacts", id);
      return;
    }
    await deleteDoc(doc(db, "contacts", id));
  },

  async clearAll(): Promise<void> {
    if (useRest()) {
      const all = await restGetCollection("contacts");
      const writes = all
        .filter((c: any) => c.id)
        .map((c: any) => ({ type: "delete" as const, path: `contacts/${c.id}` }));
      if (writes.length > 0) await restBatchWrite(writes);
      return;
    }
    const snap = await getDocs(collection(db, "contacts"));
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  },
};

export const SubRequests = {
  async getAll(): Promise<SubRequest[]> {
    if (useRest()) {
      return restGetCollection("subRequests") as Promise<SubRequest[]>;
    }
    const snap = await getDocs(collection(db, "subRequests"));
    return snap.docs.map((d) => d.data() as SubRequest);
  },

  async save(data: Omit<SubRequest, "id" | "createdAt">): Promise<SubRequest> {
    const id = genId();
    const req: SubRequest = { ...data, id, createdAt: new Date().toISOString() };
    if (useRest()) {
      await restSetDoc("subRequests", id, req);
    } else {
      await setDoc(doc(db, "subRequests", id), req);
    }
    return req;
  },

  async remove(id: string): Promise<void> {
    if (useRest()) {
      await restDeleteDoc("subRequests", id);
      return;
    }
    await deleteDoc(doc(db, "subRequests", id));
  },

  async clearAll(): Promise<void> {
    if (useRest()) {
      const all = await restGetCollection("subRequests");
      const writes = all
        .filter((s: any) => s.id)
        .map((s: any) => ({ type: "delete" as const, path: `subRequests/${s.id}` }));
      if (writes.length > 0) await restBatchWrite(writes);
      return;
    }
    const snap = await getDocs(collection(db, "subRequests"));
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  },
};

export const Users = {
  async getAll(): Promise<UserProfile[]> {
    if (useRest()) {
      return restGetCollection("users") as Promise<UserProfile[]>;
    }
    const snap = await getDocs(collection(db, "users"));
    return snap.docs.map((d) => d.data() as UserProfile);
  },

  async getById(id: string): Promise<UserProfile | null> {
    if (useRest()) {
      return restGetDoc("users", id) as Promise<UserProfile | null>;
    }
    const snap = await getDoc(doc(db, "users", id));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  },

  async getByEmail(email: string): Promise<UserProfile | null> {
    if (useRest()) {
      const results = await restQuery(
        "users",
        [{ field: "email", op: "EQUAL", value: email.toLowerCase() }]
      );
      return results.length > 0 ? (results[0] as UserProfile) : null;
    }
    const q = query(collection(db, "users"), where("email", "==", email.toLowerCase()));
    const snap = await getDocs(q);
    return snap.empty ? null : (snap.docs[0].data() as UserProfile);
  },

  async getByPhone(phone: string): Promise<UserProfile | null> {
    if (!phone) return null;
    if (useRest()) {
      const results = await restQuery(
        "users",
        [{ field: "phone", op: "EQUAL", value: phone }]
      );
      return results.length > 0 ? (results[0] as UserProfile) : null;
    }
    const q = query(collection(db, "users"), where("phone", "==", phone));
    const snap = await getDocs(q);
    return snap.empty ? null : (snap.docs[0].data() as UserProfile);
  },

  async save(id: string, data: Omit<UserProfile, "id">): Promise<UserProfile> {
    const profile: UserProfile = { ...data, id };
    if (useRest()) {
      await restSetDoc("users", id, profile);
    } else {
      await setDoc(doc(db, "users", id), profile);
    }
    return profile;
  },

  async update(id: string, updates: Partial<UserProfile>): Promise<UserProfile | null> {
    if (useRest()) {
      await restUpdateDoc("users", id, updates);
      return Users.getById(id);
    }
    await updateDoc(doc(db, "users", id), updates as Record<string, any>);
    return Users.getById(id);
  },

  async remove(id: string): Promise<void> {
    if (useRest()) {
      await restDeleteDoc("users", id);
      return;
    }
    await deleteDoc(doc(db, "users", id));
  },
};

export const Settings = {
  async getWhatsAppNumber(): Promise<string> {
    if (useRest()) {
      const data = await restGetDoc("settings", "general");
      return data?.whatsappNumber || "";
    }
    const snap = await getDoc(doc(db, "settings", "general"));
    if (snap.exists()) {
      return snap.data().whatsappNumber || "";
    }
    return "";
  },

  async setWhatsAppNumber(number: string): Promise<void> {
    if (useRest()) {
      await restSetDoc("settings", "general", { whatsappNumber: number.trim() });
      return;
    }
    await setDoc(doc(db, "settings", "general"), { whatsappNumber: number.trim() }, { merge: true });
  },
};

export const PushTokens = {
  async save(userId: string, token: string, platform: string): Promise<void> {
    if (useRest()) {
      await restSetDoc("pushTokens", token, { userId, token, platform });
      return;
    }
    await setDoc(doc(db, "pushTokens", token), { userId, token, platform });
  },

  async remove(token: string): Promise<void> {
    if (useRest()) {
      await restDeleteDoc("pushTokens", token);
      return;
    }
    await deleteDoc(doc(db, "pushTokens", token));
  },

  async getByUser(userId: string): Promise<string[]> {
    if (useRest()) {
      const results = await restQuery(
        "pushTokens",
        [{ field: "userId", op: "EQUAL", value: userId }]
      );
      return results.map((d: any) => d.token);
    }
    const q = query(collection(db, "pushTokens"), where("userId", "==", userId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data().token);
  },
};
