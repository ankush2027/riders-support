"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";

function generateDeviceId(): string {
  return "device_" + Math.random().toString(36).substring(2, 11);
}

function generateTripCode(): string {
  const words = [
    "MANALI", "LADDAKH", "SPITI", "GHAT", "HIGHWAY", "CONVOY",
    "ZANSKAR", "RANN", "VALLEY", "PEAK", "PASS", "RIDGE",
  ];
  const word = words[Math.floor(Math.random() * words.length)];
  const num = Math.floor(Math.random() * 900) + 100;
  return `${word}-${num}`;
}

export default function OnboardingPage() {
  const router = useRouter();
  const [nickname, setNickname] = useState("");
  const [tripCode, setTripCode] = useState("");
  const [mode, setMode] = useState<"create" | "join">("create");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [generatedCode] = useState(generateTripCode());

  // Redirect if already set up
  useEffect(() => {
    const stored = localStorage.getItem("ridealert_setup");
    if (stored) {
      router.replace("/dashboard");
    }
  }, [router]);

  const handleSubmit = async () => {
    setError("");
    const trimmedNick = nickname.trim();
    const code = (mode === "create" ? generatedCode : tripCode.trim()).toUpperCase();

    if (!trimmedNick) {
      setError("Please enter your rider name");
      return;
    }
    if (mode === "join" && !tripCode.trim()) {
      setError("Please enter the trip code");
      return;
    }

    setLoading(true);

    try {
      let deviceId = localStorage.getItem("ridealert_device_id");
      if (!deviceId) {
        deviceId = generateDeviceId();
        localStorage.setItem("ridealert_device_id", deviceId);
      }

      // For JOIN mode, verify trip exists
      if (mode === "join") {
        const tripRef = doc(db, "trips", code, "metadata", "info");
        const tripSnap = await getDoc(tripRef);
        if (!tripSnap.exists()) {
          setError("Trip code not found. Check the code or create a new trip.");
          setLoading(false);
          return;
        }
      }

      // For CREATE mode, create the trip
      if (mode === "create") {
        await setDoc(doc(db, "trips", code, "metadata", "info"), {
          created: serverTimestamp(),
          organizer: trimmedNick,
          tripCode: code,
        });
      }

      // Register member
      await setDoc(doc(db, "trips", code, "members", deviceId), {
        nickname: trimmedNick,
        bikeLabel: "",
        fcmToken: "",
        lastSeen: serverTimestamp(),
      });

      // Persist locally
      localStorage.setItem(
        "ridealert_setup",
        JSON.stringify({
          nickname: trimmedNick,
          tripCode: code,
          deviceId,
          bikeLabel: "",
        })
      );

      router.push("/dashboard");
    } catch (err) {
      console.error(err);
      setError("Connection error. Check your network and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="onboarding">
      <div className="onboarding-logo">
        <div className="logo-icon">🏍</div>
        <div className="logo-text">RideAlert</div>
      </div>
      <p className="onboarding-tagline">
        Emergency convoy coordination for group rides
      </p>

      <div className="onboarding-card">
        <h2>Join Your Convoy</h2>

        <div className="field-group">
          {/* Nickname */}
          <div>
            <div className="field-label">Your Rider Name</div>
            <input
              id="nickname-input"
              className="field-input"
              type="text"
              placeholder="e.g. Arjun, Priya, Raju..."
              value={nickname}
              onChange={(e) => setNickname(e.target.value.slice(0, 20))}
              maxLength={20}
              autoComplete="off"
              autoCapitalize="words"
            />
          </div>

          {/* Mode selector */}
          <div>
            <div className="field-label">Trip</div>
            <div className="trip-mode-selector">
              <button
                className={`mode-btn${mode === "create" ? " active" : ""}`}
                onClick={() => setMode("create")}
                id="mode-create-btn"
              >
                🆕 Create Trip
              </button>
              <button
                className={`mode-btn${mode === "join" ? " active" : ""}`}
                onClick={() => setMode("join")}
                id="mode-join-btn"
              >
                🔗 Join Trip
              </button>
            </div>
          </div>

          {/* Trip Code */}
          {mode === "create" ? (
            <div>
              <div className="field-label">Your Trip Code (share with riders)</div>
              <div
                style={{
                  background: "var(--surface-2)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius)",
                  padding: "14px 16px",
                  fontFamily: "var(--font-mono)",
                  fontSize: 18,
                  fontWeight: 700,
                  letterSpacing: 2,
                  color: "var(--tea)",
                  textAlign: "center",
                }}
                id="generated-trip-code"
              >
                {generatedCode}
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: "var(--text-muted)",
                  marginTop: 6,
                  textAlign: "center",
                }}
              >
                Share this code with all riders before starting
              </div>
            </div>
          ) : (
            <div>
              <div className="field-label">Trip Code (from lead rider)</div>
              <input
                id="trip-code-input"
                className="field-input"
                type="text"
                placeholder="e.g. MANALI-421"
                value={tripCode}
                onChange={(e) =>
                  setTripCode(e.target.value.toUpperCase().slice(0, 20))
                }
                maxLength={20}
                autoComplete="off"
                autoCapitalize="characters"
                style={{ fontFamily: "var(--font-mono)", letterSpacing: 2 }}
              />
            </div>
          )}
        </div>

        {error && (
          <div
            style={{
              background: "var(--stop-dim)",
              border: "1px solid rgba(255,23,68,0.3)",
              borderRadius: "var(--radius)",
              padding: "12px 14px",
              fontSize: 13,
              color: "var(--stop)",
              marginBottom: 16,
            }}
            role="alert"
          >
            ⚠️ {error}
          </div>
        )}

        <button
          className="join-btn"
          onClick={handleSubmit}
          disabled={loading}
          id="join-convoy-btn"
        >
          {loading ? "Connecting..." : mode === "create" ? "🚀 CREATE CONVOY" : "🔗 JOIN CONVOY"}
        </button>
      </div>
    </main>
  );
}
