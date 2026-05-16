"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ArrowLeft, User, Tag, Bell, LogOut } from "lucide-react";

export default function SettingsPage() {
  const router = useRouter();
  const [nickname, setNickname] = useState("");
  const [bikeLabel, setBikeLabel] = useState("");
  const [tripCode, setTripCode] = useState("");
  const [deviceId, setDeviceId] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("ridealert_setup");
    if (!stored) { router.replace("/"); return; }
    const data = JSON.parse(stored);
    setNickname(data.nickname || "");
    setBikeLabel(data.bikeLabel || "");
    setTripCode(data.tripCode || "");
    setDeviceId(data.deviceId || "");
  }, [router]);

  const handleSave = async () => {
    if (!nickname.trim()) return;
    setSaving(true);
    try {
      const newData = {
        nickname: nickname.trim(),
        bikeLabel: bikeLabel.trim(),
        tripCode,
        deviceId,
      };
      localStorage.setItem("ridealert_setup", JSON.stringify(newData));

      // Update in Firestore
      await setDoc(
        doc(db, "trips", tripCode, "members", deviceId),
        {
          nickname: newData.nickname,
          bikeLabel: newData.bikeLabel,
          lastSeen: serverTimestamp(),
        },
        { merge: true }
      );

      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleLeaveTrip = () => {
    if (!confirm("Leave this convoy? You will need to join or create a new trip.")) return;
    localStorage.removeItem("ridealert_setup");
    router.replace("/");
  };

  return (
    <div className="settings-page">
      <button className="settings-back" onClick={() => router.back()} id="settings-back-btn">
        <ArrowLeft size={18} />
        Back to Dashboard
      </button>

      <div style={{ padding: "0 16px 8px", borderBottom: "1px solid var(--border)" }}>
        <div style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>Settings</div>
        <div style={{ fontSize: 13, color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
          Trip: {tripCode}
        </div>
      </div>

      <div className="settings-list" style={{ marginTop: 16 }}>
        {/* Nickname */}
        <div className="settings-item">
          <div className="settings-item-label">
            <User size={12} style={{ display: "inline", marginRight: 4 }} />
            Rider Name
          </div>
          <input
            id="settings-nickname"
            className="field-input"
            value={nickname}
            onChange={(e) => setNickname(e.target.value.slice(0, 20))}
            maxLength={20}
            autoComplete="off"
          />
        </div>

        {/* Bike Label */}
        <div className="settings-item">
          <div className="settings-item-label">
            <Tag size={12} style={{ display: "inline", marginRight: 4 }} />
            Bike Label (optional)
          </div>
          <input
            id="settings-bike-label"
            className="field-input"
            placeholder="e.g. Bike 1, Lead, Sweep..."
            value={bikeLabel}
            onChange={(e) => setBikeLabel(e.target.value.slice(0, 20))}
            maxLength={20}
            autoComplete="off"
          />
        </div>

        {/* Save button */}
        <button
          className="join-btn"
          onClick={handleSave}
          disabled={saving}
          id="settings-save-btn"
          style={{ margin: "0" }}
        >
          {saving ? "Saving..." : saved ? "✅ Saved!" : "Save Changes"}
        </button>

        {/* Notifications */}
        <div className="settings-item">
          <div className="settings-item-label">
            <Bell size={12} style={{ display: "inline", marginRight: 4 }} />
            Push Notifications
          </div>
          <div style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 8 }}>
            Status:{" "}
            <strong style={{ color: "var(--text)" }}>
              {typeof window !== "undefined" && "Notification" in window
                ? Notification.permission
                : "not supported"}
            </strong>
          </div>
          <div style={{ fontSize: 12, color: "var(--text-muted)", lineHeight: 1.5 }}>
            💡 iOS: Install to Home Screen → allow notifications when prompted.
            <br />
            Android: Tap &ldquo;Enable&rdquo; on the main dashboard.
          </div>
        </div>

        {/* Trip code display */}
        <div className="settings-item">
          <div className="settings-item-label">Trip Code</div>
          <div
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: 2,
              color: "var(--tea)",
              textAlign: "center",
              padding: "8px 0",
            }}
          >
            {tripCode}
          </div>
          <div style={{ fontSize: 12, color: "var(--text-muted)", textAlign: "center" }}>
            Share this with other riders to join your convoy
          </div>
        </div>

        {/* Leave trip */}
        <button
          className="settings-danger-btn"
          onClick={handleLeaveTrip}
          id="leave-trip-btn"
        >
          <LogOut size={16} style={{ display: "inline", marginRight: 8 }} />
          Leave Convoy
        </button>
      </div>
    </div>
  );
}
