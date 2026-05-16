"use client";

import { getToken, onMessage } from "firebase/messaging";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { db, getMessagingInstance } from "./firebase";

export async function requestPermissionAndGetToken(
  tripCode: string,
  deviceId: string,
  nickname: string
): Promise<string | null> {
  try {
    const messaging = await getMessagingInstance();
    if (!messaging) {
      console.warn("Firebase Messaging not supported in this browser");
      return null;
    }

    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      console.warn("Notification permission denied");
      return null;
    }

    const token = await getToken(messaging, {
      vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
      serviceWorkerRegistration: await navigator.serviceWorker.ready,
    });

    if (token) {
      await saveFCMToken(tripCode, deviceId, token, nickname);
    }

    return token;
  } catch (err) {
    console.error("Error getting FCM token:", err);
    return null;
  }
}

export async function saveFCMToken(
  tripCode: string,
  deviceId: string,
  token: string,
  nickname: string,
  bikeLabel: string = ""
): Promise<void> {
  const memberRef = doc(db, "trips", tripCode, "members", deviceId);
  await setDoc(
    memberRef,
    {
      nickname,
      bikeLabel,
      fcmToken: token,
      lastSeen: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function updateLastSeen(
  tripCode: string,
  deviceId: string
): Promise<void> {
  const memberRef = doc(db, "trips", tripCode, "members", deviceId);
  await setDoc(memberRef, { lastSeen: serverTimestamp() }, { merge: true });
}

export function onForegroundMessage(
  callback: (payload: {
    title: string;
    body: string;
    data?: Record<string, string>;
  }) => void
): (() => void) | null {
  let unsubscribe: (() => void) | null = null;

  getMessagingInstance().then((messaging) => {
    if (!messaging) return;
    unsubscribe = onMessage(messaging, (payload) => {
      callback({
        title: payload.notification?.title || "",
        body: payload.notification?.body || "",
        data: payload.data as Record<string, string> | undefined,
      });
    });
  });

  return () => {
    if (unsubscribe) unsubscribe();
  };
}
