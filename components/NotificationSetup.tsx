"use client";

import { useState, useEffect } from "react";
import { Bell, BellOff } from "lucide-react";
import { requestPermissionAndGetToken } from "@/lib/fcm";

interface NotificationSetupProps {
  tripCode: string;
  deviceId: string;
  nickname: string;
}

export default function NotificationSetup({
  tripCode,
  deviceId,
  nickname,
}: NotificationSetupProps) {
  const [permissionState, setPermissionState] =
    useState<NotificationPermission>("default");
  const [isRequesting, setIsRequesting] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    setPermissionState(Notification.permission);
  }, []);

  const handleEnable = async () => {
    setIsRequesting(true);
    try {
      const token = await requestPermissionAndGetToken(
        tripCode,
        deviceId,
        nickname
      );
      setPermissionState(Notification.permission);
      if (token) {
        console.log("FCM Token registered successfully");
      }
    } catch (err) {
      console.error("Failed to enable notifications:", err);
    } finally {
      setIsRequesting(false);
    }
  };

  // Hide if already granted or permanently denied or dismissed
  if (
    permissionState === "granted" ||
    permissionState === "denied" ||
    dismissed
  ) {
    return null;
  }

  return (
    <div className="notif-banner" role="alert" id="notif-setup-banner">
      <BellOff size={20} style={{ color: "var(--fuel)", flexShrink: 0 }} />
      <div className="notif-banner-text">
        <strong>Enable Notifications</strong>
        Get emergency alerts even when app is in background
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <button
          className="notif-enable-btn"
          onClick={handleEnable}
          disabled={isRequesting}
          id="enable-notif-btn"
        >
          {isRequesting ? "..." : <><Bell size={12} style={{ display: "inline", marginRight: 4 }} />Enable</>}
        </button>
        <button
          onClick={() => setDismissed(true)}
          style={{
            background: "none",
            border: "none",
            color: "var(--text-dim)",
            fontSize: 10,
            cursor: "pointer",
            textAlign: "center",
          }}
        >
          Skip
        </button>
      </div>
    </div>
  );
}
