"use client";

import { Alert, ALERT_CONFIG } from "@/lib/alerts";

interface AcknowledgeModalProps {
  alert: Alert | null;
  onAcknowledge: (alertId: string) => void;
  onDismiss: () => void;
}

export default function AcknowledgeModal({
  alert,
  onAcknowledge,
  onDismiss,
}: AcknowledgeModalProps) {
  if (!alert) return null;

  const config = ALERT_CONFIG[alert.type];

  const handleAcknowledge = () => {
    if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
    onAcknowledge(alert.id);
    onDismiss();
  };

  return (
    <div
      className="ack-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onDismiss();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`Incoming alert: ${config.label} from ${alert.senderNickname}`}
      id="ack-modal"
    >
      <div className="ack-modal">
        <span className="ack-modal-emoji">{config.emoji}</span>

        <div
          className="ack-modal-type"
          style={{ color: config.color }}
        >
          {config.label}
        </div>

        <div className="ack-modal-sender">
          from <strong>{alert.senderNickname}</strong>
        </div>

        <button
          className="ack-modal-btn"
          onClick={handleAcknowledge}
          id="ack-modal-btn"
          autoFocus
        >
          ✅ ACKNOWLEDGE
        </button>

        <button
          onClick={onDismiss}
          style={{
            marginTop: 12,
            background: "none",
            border: "none",
            color: "var(--text-muted)",
            fontSize: 13,
            cursor: "pointer",
            padding: "8px",
          }}
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
