"use client";

import { useNetworkStatus } from "@/lib/useAlerts";

export default function ConnectionStatus() {
  const { isOnline, isWeak } = useNetworkStatus();

  const label = !isOnline ? "OFFLINE" : isWeak ? "WEAK" : "ONLINE";
  const className = `connection-badge ${!isOnline ? "offline" : isWeak ? "weak" : "online"}`;

  return (
    <div className={className} aria-live="polite" role="status">
      <span className="status-dot" />
      {label}
    </div>
  );
}
