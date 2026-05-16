"use client";

import { useState, useEffect, useCallback } from "react";
import { subscribeToAlerts, acknowledgeAlert, Alert } from "./alerts";

export function useAlerts(tripCode: string, nickname: string) {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tripCode) return;

    const unsubscribe = subscribeToAlerts(tripCode, (newAlerts) => {
      setAlerts(newAlerts);
      setLoading(false);
    });

    return unsubscribe;
  }, [tripCode]);

  const acknowledge = useCallback(
    async (alertId: string) => {
      if (!tripCode || !nickname) return;
      try {
        await acknowledgeAlert(tripCode, alertId, nickname);
      } catch (err) {
        console.error("Failed to acknowledge alert:", err);
      }
    },
    [tripCode, nickname]
  );

  return { alerts, loading, acknowledge };
}

export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(true);
  const [connectionType, setConnectionType] = useState<string>("unknown");

  useEffect(() => {
    if (typeof window === "undefined") return;

    setIsOnline(navigator.onLine);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Check connection type on Android
    const nav = navigator as Navigator & {
      connection?: { effectiveType: string };
    };
    if (nav.connection) {
      setConnectionType(nav.connection.effectiveType);
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const isWeak =
    isOnline && (connectionType === "2g" || connectionType === "slow-2g");

  return { isOnline, isWeak, connectionType };
}
