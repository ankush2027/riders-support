"use client";

import { useRouter } from "next/navigation";
import { Settings } from "lucide-react";
import ConnectionStatus from "./ConnectionStatus";

interface HeaderProps {
  tripCode: string;
  nickname: string;
  bikeLabel: string;
}

export default function Header({ tripCode, nickname, bikeLabel }: HeaderProps) {
  const router = useRouter();

  return (
    <header className="app-header">
      <div className="header-left">
        <div>
          <div className="header-logo">🏍 RideAlert</div>
          <div className="header-trip">
            {tripCode} {bikeLabel ? `· ${bikeLabel}` : ""} · {nickname}
          </div>
        </div>
      </div>

      <div className="header-right">
        <ConnectionStatus />
        <button
          id="settings-btn"
          onClick={() => router.push("/settings")}
          style={{
            background: "none",
            border: "none",
            color: "var(--text-muted)",
            padding: "6px",
            borderRadius: "8px",
            display: "flex",
            alignItems: "center",
            cursor: "pointer",
          }}
          aria-label="Settings"
        >
          <Settings size={20} />
        </button>
      </div>
    </header>
  );
}
