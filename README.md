# 🏍 RideAlert

> **Emergency convoy coordination PWA for group road trips in low-network areas.**

A fast, mobile-first Progressive Web App for 15+ riders traveling together on bikes or scooters in hill/ghat areas. One-tap emergency alerts sent to all convoy members in real-time.

---

## Features

- 🛑 **5 Emergency Alert Buttons** — STOP, HELP, FUEL, WAIT, TEA STOP
- 📡 **Real-time Alerts** — Firebase Firestore realtime sync
- 🔔 **Push Notifications** — FCM with lock-screen support
- 🔁 **Repeat Burst** — Emergency alerts repeat every 8s until acknowledged
- ✅ **Acknowledge System** — Any rider can confirm they received the alert
- 📶 **Offline Indicator** — ONLINE / OFFLINE / WEAK status
- 📲 **Installable PWA** — "Add to Home Screen" on iOS and Android
- 🌙 **Dark Mode** — Neon emergency color design

---

## Quick Start (Deployment)

### Step 1 — Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project (e.g., `ridealert`)
3. **Enable Firestore Database** → Start in production mode
4. **Enable Cloud Messaging** (no additional setup needed)

### Step 2 — Get Firebase Config

1. Firebase Console → Project Settings → Your apps → Add app (Web)
2. Copy the config object values

### Step 3 — Get VAPID Key (for push notifications)

1. Firebase Console → Project Settings → Cloud Messaging → Web Push certificates
2. Click "Generate key pair"
3. Copy the VAPID key

### Step 4 — Get Admin Service Account

1. Firebase Console → Project Settings → Service accounts
2. Click "Generate new private key" → Download JSON
3. Open the JSON file, copy its contents as a single line

### Step 5 — Set Environment Variables

```bash
cp .env.example .env.local
# Fill in all values in .env.local
```

| Variable | Source |
|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase Console → Project Settings → Your apps |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Same |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Same |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Same |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Same |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Same |
| `NEXT_PUBLIC_FIREBASE_VAPID_KEY` | Cloud Messaging → Web Push certificates |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Service accounts → Generate new private key |

### Step 6 — Deploy Firestore Rules

```bash
npm install -g firebase-tools
firebase login
firebase init firestore  # Select existing project
firebase deploy --only firestore:rules
```

### Step 7 — Deploy to Vercel

```bash
# Install Vercel CLI (optional)
npm i -g vercel

# Or push to GitHub and connect on vercel.com
vercel --prod
```

In Vercel dashboard → Project → Settings → Environment Variables — add all the same variables from `.env.local`.

### Step 8 — Update firebase-messaging-sw.js

After deployment, you must update `public/firebase-messaging-sw.js` with your actual Firebase config values (the service worker can't read env vars at runtime):

```js
firebase.initializeApp({
  apiKey: "YOUR_ACTUAL_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID",
});
```

---

## Local Development

```bash
npm install
cp .env.example .env.local
# Fill .env.local with your Firebase values

npm run dev
# Visit http://localhost:3000
```

> **Note:** Push notifications require HTTPS. For local testing use:
> ```bash
> npx next dev --experimental-https
> ```

---

## How It Works

### Trip Code System
- **Lead rider** opens app → Creates trip → Gets a code like `MANALI-421`
- **Other riders** open app → Join trip → Enter the same code
- All riders are now in the same "room" in Firestore

### Alert Flow
1. Rider presses a button (hold for STOP/HELP to prevent accidents)
2. Alert written to `trips/{code}/alerts`
3. Server sends FCM push to all registered devices
4. Emergency alerts (STOP/HELP) get 3 repeat notifications at 8s intervals
5. Any rider taps ACKNOWLEDGE → repeats stop, alert marked done

### iOS Setup
1. Open Safari on iPhone → navigate to your deployed URL
2. Tap Share button → "Add to Home Screen"
3. Open from Home Screen → tap "Enable Notifications" when prompted
4. **Push notifications only work when installed as PWA on iOS 16.4+**

### Android Setup
1. Open Chrome → navigate to your deployed URL
2. Tap "Add to Home Screen" (or 3-dot menu → Install app)
3. Tap "Enable Notifications" on the dashboard banner

---

## Tech Stack

| | |
|---|---|
| **Frontend** | Next.js 14 (App Router) |
| **Styling** | Vanilla CSS (custom properties) |
| **Realtime DB** | Firebase Firestore |
| **Push Notifications** | Firebase Cloud Messaging v1 |
| **Service Worker** | Serwist + firebase-messaging-sw.js |
| **Hosting** | Vercel (free tier) |
| **Backend API** | Next.js API Routes + Firebase Admin SDK |

---

## Firestore Schema

```
/trips/{tripCode}/
  /metadata/info
    created: timestamp
    organizer: string
    tripCode: string
    
  /members/{deviceId}
    nickname: string
    bikeLabel: string
    fcmToken: string
    lastSeen: timestamp
    
  /alerts/{alertId}
    type: "STOP" | "HELP" | "FUEL" | "WAIT" | "TEA_STOP"
    senderNickname: string
    senderDeviceId: string
    timestamp: timestamp
    acknowledged: boolean
    acknowledgedBy: string | null
    acknowledgedAt: timestamp | null
```

---

## iOS Notification Limitations

> Push notifications on iOS require:
> - iOS 16.4 or later
> - PWA installed via "Add to Home Screen"
> - User explicitly allows notifications in Safari prompt
> - Vibration API is NOT available on iOS (Android only)

---

## License

MIT — Build something awesome and ride safe! 🏍
# riders-support
