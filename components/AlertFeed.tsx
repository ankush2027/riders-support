"use client";

import { formatDistanceToNow } from "date-fns";
import { CheckCircle, Clock } from "lucide-react";
import { Alert, ALERT_CONFIG } from "@/lib/alerts";

interface AlertFeedProps {
  alerts: Alert[];
  loading: boolean;
  onAcknowledge: (alertId: string) => void;
  myDeviceId: string;
}

export default function AlertFeed({
  alerts,
  loading,
  onAcknowledge,
  myDeviceId,
}: AlertFeedProps) {
  const unacknowledgedCount = alerts.filter((a) => !a.acknowledged).length;

  return (
    <div className="feed-section">
      <div className="feed-header">
        <span className="feed-title">Live Alerts</span>
        <span className="feed-count">
          {loading ? "..." : `${unacknowledgedCount} pending`}
        </span>
      </div>

      {!loading && alerts.length === 0 && (
        <div className="feed-empty">
          <span className="feed-empty-icon">📡</span>
          No alerts yet — ride safe!
        </div>
      )}

      {alerts.map((alert) => {
        const config = ALERT_CONFIG[alert.type];
        const isMine = alert.senderDeviceId === myDeviceId;
        const timeAgo = alert.timestamp
          ? formatDistanceToNow(alert.timestamp.toDate(), { addSuffix: true })
          : "just now";

        return (
          <div
            key={alert.id}
            className={`alert-card${alert.acknowledged ? " acknowledged" : ""}`}
            id={`alert-${alert.id}`}
          >
            {/* Alert Type Badge */}
            <div
              className="alert-type-badge"
              style={{
                background: config.color + "22",
                border: `1px solid ${config.color}44`,
              }}
            >
              {config.emoji}
            </div>

            <div className="alert-card-body">
              <div className="alert-sender">
                <span>{isMine ? "You" : alert.senderNickname}</span>
                <span
                  className="alert-type-label"
                  style={{
                    background: config.color + "22",
                    color: config.color,
                  }}
                >
                  {config.label}
                </span>
              </div>

              <div className="alert-time">
                <Clock size={11} style={{ display: "inline", marginRight: 4 }} />
                {timeAgo}
              </div>

              {!alert.acknowledged && !isMine && (
                <button
                  className="ack-btn"
                  onClick={() => onAcknowledge(alert.id)}
                  id={`ack-btn-${alert.id}`}
                >
                  ✅ ACKNOWLEDGE
                </button>
              )}

              {alert.acknowledged && (
                <div className="ack-status">
                  <CheckCircle size={13} />
                  ACK&apos;d by {alert.acknowledgedBy || "someone"}
                </div>
              )}

              {!alert.acknowledged && isMine && (
                <div className="ack-status" style={{ color: "var(--text-muted)" }}>
                  <Clock size={13} />
                  Waiting for acknowledgement...
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
