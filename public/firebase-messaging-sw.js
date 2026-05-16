// Firebase Messaging Service Worker
// Handles background push notifications when the app is not in focus

importScripts("https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js");

// Firebase config is injected at runtime via self.__FIREBASE_CONFIG
// For security, we read from a globally accessible config object
firebase.initializeApp({
  apiKey: "AIzaSyALtpAMn-HiO-FELFXua3Y8yMl5FoDDjvI",
  authDomain: "ridealert-405af.firebaseapp.com",
  projectId: "ridealert-405af",
  storageBucket: "ridealert-405af.firebasestorage.app",
  messagingSenderId: "831530528526",
  appId: "1:831530528526:web:f58491b96014712cd2b15f",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const { title, body } = payload.notification || {};
  const data = payload.data || {};
  const isEmergency =
    data.alertType === "STOP" || data.alertType === "HELP";

  const notificationOptions = {
    body: body || "RideAlert notification",
    icon: "/icons/icon-192.png",
    badge: "/icons/badge-72.png",
    tag: `ridealert-${data.alertId || "general"}`,
    renotify: true,
    requireInteraction: isEmergency,
    silent: false,
    vibrate: isEmergency
      ? [0, 300, 100, 300, 100, 300, 100, 300]
      : [0, 200, 100, 200],
    data: {
      url: "/dashboard",
      alertId: data.alertId,
      tripCode: data.tripCode,
    },
    actions: [
      {
        action: "acknowledge",
        title: "✅ ACKNOWLEDGE",
      },
      {
        action: "open",
        title: "Open App",
      },
    ],
  };

  self.registration.showNotification(
    title || "🚨 RideAlert",
    notificationOptions
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const data = event.notification.data || {};
  const url = data.url || "/dashboard";

  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        // If the app is already open, focus it
        for (const client of clientList) {
          if (client.url.includes("/dashboard") && "focus" in client) {
            client.focus();
            client.postMessage({
              type: "NOTIFICATION_CLICK",
              action: event.action,
              alertId: data.alertId,
              tripCode: data.tripCode,
            });
            return;
          }
        }
        // Otherwise open a new window
        if (clients.openWindow) {
          return clients.openWindow(url);
        }
      })
  );
});
