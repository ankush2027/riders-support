"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import AlertButton from "@/components/AlertButton";
import AlertFeed from "@/components/AlertFeed";
import AcknowledgeModal from "@/components/AcknowledgeModal";
import NotificationSetup from "@/components/NotificationSetup";
import { sendAlert, AlertType, Alert } from "@/lib/alerts";
import { useAlerts } from "@/lib/useAlerts";
import { onForegroundMessage, updateLastSeen } from "@/lib/fcm";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";

interface RiderSetup {
  nickname: string;
  tripCode: string;
  deviceId: string;
  bikeLabel: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const [setup, setSetup] = useState<RiderSetup | null>(null);
  const [sending, setSending] = useState(false);
  const [sentAlert, setSentAlert] = useState<{ label: string; emoji: string } | null>(null);
  const [incomingAlert, setIncomingAlert] = useState<Alert | null>(null);
  const sentFlashRef = useRef<HTMLDivElement>(null);

  // Load setup from localStorage
  useEffect(() => {
    const stored = localStorage.getItem("ridealert_setup");
    if (!stored) {
      router.replace("/");
      return;
    }
    const data: RiderSetup = JSON.parse(stored);
    setSetup(data);
  }, [router]);

  // Subscribe to alerts
  const { alerts, acknowledge } = useAlerts(
    setup?.tripCode || "",
    setup?.nickname || ""
  );

  // Register service worker for FCM
  useEffect(() => {
    if (typeof window === "undefined" || !setup) return;

    // Register firebase-messaging-sw.js for FCM
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/firebase-messaging-sw.js", { scope: "/" })
        .catch(console.error);
    }

    // Update last seen every 30 seconds
    const interval = setInterval(() => {
      updateLastSeen(setup.tripCode, setup.deviceId).catch(console.error);
    }, 30000);

    return () => clearInterval(interval);
  }, [setup]);

  // Foreground FCM message handler
  useEffect(() => {
    if (!setup) return;

    const unsub = onForegroundMessage((payload) => {
      const alertId = payload.data?.alertId;
      const senderNickname = payload.data?.senderNickname;
      if (!alertId || !senderNickname) return;

      // Find the alert in our realtime feed
      const matchedAlert = alerts.find((a) => a.id === alertId);
      if (matchedAlert && !matchedAlert.acknowledged) {
        setIncomingAlert(matchedAlert);
        // Vibrate on Android
        if (navigator.vibrate) navigator.vibrate([300, 100, 300, 100, 300]);
      }
    });

    return () => {
      if (unsub) unsub();
    };
  }, [setup, alerts]);

  // Handle notification click from service worker
  useEffect(() => {
    if (!setup) return;

    const handler = (event: MessageEvent) => {
      if (event.data?.type === "NOTIFICATION_CLICK" && event.data?.alertId) {
        const matchedAlert = alerts.find((a) => a.id === event.data.alertId);
        if (matchedAlert && !matchedAlert.acknowledged) {
          setIncomingAlert(matchedAlert);
        }
      }
    };

    navigator.serviceWorker?.addEventListener("message", handler);
    return () => navigator.serviceWorker?.removeEventListener("message", handler);
  }, [setup, alerts]);

  const handleAlertPress = useCallback(
    async (type: AlertType) => {
      if (!setup || sending) return;
      setSending(true);

      const ALERT_CONFIG_LABELS: Record<AlertType, { label: string; emoji: string }> = {
        STOP: { label: "STOP", emoji: "🛑" },
        HELP: { label: "HELP", emoji: "🆘" },
        FUEL: { label: "FUEL", emoji: "⛽" },
        WAIT: { label: "WAIT", emoji: "⏳" },
        TEA_STOP: { label: "TEA STOP", emoji: "🍵" },
      };

      try {
        // Write to Firestore
        const alertId = await sendAlert(
          setup.tripCode,
          setup.nickname,
          setup.deviceId,
          type
        );

        // Show sent flash
        setSentAlert(ALERT_CONFIG_LABELS[type]);
        setTimeout(() => setSentAlert(null), 2000);

        // Trigger FCM via API
        await fetch("/api/send-notification", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tripCode: setup.tripCode,
            alertType: type,
            senderNickname: setup.nickname,
            alertId,
          }),
        });
      } catch (err) {
        console.error("Failed to send alert:", err);
      } finally {
        setSending(false);
      }
    },
    [setup, sending]
  );

  const handleAcknowledge = useCallback(
    async (alertId: string) => {
      await acknowledge(alertId);
      setIncomingAlert(null);
    },
    [acknowledge]
  );

  if (!setup) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--text-muted)",
          fontSize: 14,
        }}
      >
        Loading...
      </div>
    );
  }

  const ALERT_BUTTONS: AlertType[] = ["STOP", "HELP", "FUEL", "WAIT", "TEA_STOP"];

  return (
    <div className="page">
      <Header
        tripCode={setup.tripCode}
        nickname={setup.nickname}
        bikeLabel={setup.bikeLabel}
      />

      <NotificationSetup
        tripCode={setup.tripCode}
        deviceId={setup.deviceId}
        nickname={setup.nickname}
      />

      {/* Alert Buttons */}
      <div className="alert-grid">
        {ALERT_BUTTONS.map((type) => (
          <AlertButton
            key={type}
            type={type}
            onPress={handleAlertPress}
            disabled={sending}
          />
        ))}
      </div>

      {/* Alert Feed */}
      <AlertFeed
        alerts={alerts}
        loading={false}
        onAcknowledge={handleAcknowledge}
        myDeviceId={setup.deviceId}
      />

      {/* Sent Flash */}
      <div
        ref={sentFlashRef}
        className={`sent-flash${sentAlert ? " visible" : ""}`}
        role="status"
        aria-live="polite"
      >
        {sentAlert && (
          <>
            <span className="sent-flash-emoji">{sentAlert.emoji}</span>
            <div className="sent-flash-label" style={{ color: "var(--text)" }}>
              {sentAlert.label} SENT
            </div>
            <div className="sent-flash-sub">Alert sent to all riders</div>
          </>
        )}
      </div>

      {/* Incoming Alert Modal */}
      {incomingAlert && (
        <AcknowledgeModal
          alert={incomingAlert}
          onAcknowledge={handleAcknowledge}
          onDismiss={() => setIncomingAlert(null)}
        />
      )}
    </div>
  );
}
