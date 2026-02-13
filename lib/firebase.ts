import { initializeApp, getApps, getApp } from "firebase/app";
import { initializeFirestore, getFirestore, connectFirestoreEmulator } from "firebase/firestore";
import { initializeAuth, getAuth, browserLocalPersistence } from "firebase/auth";
import { Platform } from "react-native";

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

let app: ReturnType<typeof initializeApp>;
if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApp();
}

let auth: ReturnType<typeof getAuth>;
if (getApps().length <= 1) {
  try {
    if (Platform.OS === "web") {
      auth = initializeAuth(app, {
        persistence: browserLocalPersistence,
      });
    } else {
      const AsyncStorage = require("@react-native-async-storage/async-storage").default;
      // @ts-ignore
      const { getReactNativePersistence } = require("firebase/auth");
      auth = initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage),
      });
    }
  } catch {
    auth = getAuth(app);
  }
} else {
  auth = getAuth(app);
}

let db: ReturnType<typeof getFirestore>;
try {
  db = initializeFirestore(app, {
    experimentalForceLongPolling: true,
    experimentalAutoDetectLongPolling: false,
  });
} catch {
  db = getFirestore(app);
}

export { app, auth, db };
