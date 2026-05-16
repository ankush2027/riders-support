export default function OfflinePage() {
  return (
    <div className="offline-page">
      <div className="offline-icon">📡</div>
      <h1 className="offline-title">You&apos;re Offline</h1>
      <p className="offline-desc">
        No network connection detected.
        <br />
        <br />
        Recent alerts have been cached locally. Reconnect to send new alerts and
        receive updates from your convoy.
        <br />
        <br />
        <span style={{ fontSize: 13, color: "var(--text-dim)" }}>
          RideAlert works best with any signal — even 2G.
        </span>
      </p>
    </div>
  );
}
