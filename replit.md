# Nexora - Client Services App

## Overview
Nexora is a mobile-first client services app built with Expo (React Native) frontend and a minimal Express backend. It uses Firebase (Firestore + Firebase Auth) for all data storage and authentication, with the backend only handling Stripe payments and serving the Expo landing page.

## Recent Changes
- 2026-02-13: **MAJOR: Full Firebase Migration** - Migrated from PostgreSQL/Express API to Firebase Client SDK
  - Authentication moved to Firebase Auth (email/password + phone-based login)
  - All data (chats, orders, notifications, OTT apps, bookings, users, push tokens) moved to Firestore
  - Backend stripped down to Stripe checkout + landing page only
  - No firebase-admin or service account keys used - pure client-side Firebase SDK
  - lib/firebase.ts (Firebase config), lib/firestore.ts (Firestore service layer) created
  - Order IDs changed from numeric (PostgreSQL serial) to Firestore auto-generated strings
- 2026-02-12: Services page redesigned: gradient hero card, stats row, improved sub cards, CTA chat card
- 2026-02-12: Edit Profile screen, Stripe payment integration, My Orders tab, notification system
- 2026-02-11: Initial build through admin panel, chat system, OTT app management

## Architecture

### Frontend (Expo Router - file-based routing)
- `app/_layout.tsx` - Root layout with providers (Auth, Admin, QueryClient)
- `app/auth.tsx` - Login/Signup screen (Firebase Auth)
- `app/(tabs)/` - Main tab navigation (Home, Services, My Orders, Profile)
- `app/service-detail.tsx` - Meta Ads service detail with booking form + Stripe checkout
- `app/subscriptions.tsx` - Premium app subscriptions (loads from Firestore)
- `app/chat.tsx` - In-app support chat (Firestore-backed)
- `app/edit-profile.tsx` - Edit profile (Firebase Auth updates)
- `app/admin-login.tsx` - Admin login (password-protected)
- `app/admin-dashboard.tsx` - Admin dashboard with 7 tabs (all Firestore-backed)
- `app/admin-chat.tsx` - Admin chat reply screen

### Firebase (Client SDK - No Admin SDK)
- `lib/firebase.ts` - Firebase app initialization and auth/firestore exports
- `lib/firestore.ts` - Complete Firestore service layer with CRUD operations for:
  - **Users** collection: user profiles synced from Firebase Auth
  - **Chats** collection with **messages** subcollection: support chat system
  - **Orders** collection: service orders with status tracking
  - **Notifications** collection: in-app notifications for order updates
  - **OttApps** collection: admin-managed OTT app listings
  - **Bookings** collection: Meta Ads bookings
  - **SubscriptionRequests** collection: premium app subscription requests
  - **PushTokens** collection: expo push notification tokens
  - **Config** collection: app configuration (WhatsApp number, etc.)
- Firebase config uses EXPO_PUBLIC_ prefixed environment variables

### Backend (Express on port 5000 - Minimal)
- Serves Expo landing page with QR code
- Stripe integration only:
  - POST /api/checkout - Create Stripe checkout session
  - POST /api/stripe/webhook - Stripe webhook handler
  - GET /api/payment-success - Success page after payment
  - GET /api/payment-cancel - Cancel page if payment aborted
- No data API routes - all data operations are client-side via Firestore

### Key Libraries
- `firebase` - Firebase Client SDK (Auth + Firestore)
- `@expo-google-fonts/inter` - Custom typography
- `expo-linear-gradient` - Gradient backgrounds
- `expo-haptics` - Haptic feedback
- `@react-native-async-storage/async-storage` - Local data persistence (admin session)

### State Management
- `lib/auth-context.tsx` - Firebase Auth state (onAuthStateChanged listener + Firestore user profile)
- `lib/admin-context.tsx` - Admin auth state (AsyncStorage-backed, persists across navigation)
- `lib/storage.ts` - Booking, subscription request storage (Firestore-backed)
- `lib/admin-storage.ts` - Full CRUD for OTT apps, bookings, users, sub requests (Firestore-backed)
- `lib/notifications.ts` - Push notification registration, token management
- `lib/data.ts` - Static service data and default subscription apps
- `lib/shadows.ts` - Cross-platform card shadow utility
- `lib/theme-context.tsx` - Dark/light theme provider
- `lib/useTheme.ts` - Theme hook

### Chat System
- **Floating Chat Button**: Teal chat icon on home screen (bottom-right)
- **Issue Category Selection**: User picks Meta Ads or Subscription issue
- **Chat UI**: Modern rounded bubbles, timestamps, seen/delivered status
- **Real-time Updates**: Firestore onSnapshot listeners for live updates
- **Admin Management**: View all chats, reply, mark resolved/reopen, delete
- **Data Storage**: Firestore chats collection with messages subcollection

### Admin Panel
- **Hidden entry**: Long-press (800ms) on "About Nexora" in Profile tab
- **Password**: `nexora2025`
- **Session**: Persisted via AsyncStorage (survives navigation)
- **Tabs**:
  - Overview: Stats cards (Users, Bookings, Premium Orders, Chats, Orders), quick clear actions
  - Chats: View all chats, reply, resolve/reopen, delete conversations
  - OTT Apps: Full CRUD with icon picker, color picker, live preview
  - Bookings: View/delete individual bookings or clear all
  - Premium Orders: View/delete subscription requests
  - Orders: View all orders, change status (Pending/In Progress/Completed/Cancelled) with notifications
  - Users: View/delete registered users

### Environment Variables (Secrets)
- `EXPO_PUBLIC_FIREBASE_API_KEY` - Firebase Web API key
- `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN` - Firebase Auth domain
- `EXPO_PUBLIC_FIREBASE_PROJECT_ID` - Firebase project ID
- `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET` - Firebase storage bucket
- `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` - Firebase messaging sender ID
- `EXPO_PUBLIC_FIREBASE_APP_ID` - Firebase app ID

## User Preferences
- Firebase Client SDK only (no firebase-admin, no service account keys)
- Frontend-only architecture for data operations
- Backend reserved for Stripe payments only
