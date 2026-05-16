"use client";

import { useCallback, useRef, useState } from "react";
import { AlertType, ALERT_CONFIG } from "@/lib/alerts";

interface AlertButtonProps {
  type: AlertType;
  onPress: (type: AlertType) => void;
  disabled?: boolean;
}

export default function AlertButton({
  type,
  onPress,
  disabled = false,
}: AlertButtonProps) {
  const config = ALERT_CONFIG[type];
  const isEmergency = config.isEmergency;
  const holdDuration = isEmergency ? 500 : 0; // ms hold for emergency buttons

  const [isHolding, setIsHolding] = useState(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  const triggerRipple = (e: React.PointerEvent<HTMLButtonElement>) => {
    const btn = btnRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const ripple = document.createElement("span");
    ripple.className = "btn-ripple";
    const size = Math.max(rect.width, rect.height);
    ripple.style.cssText = `width:${size}px;height:${size}px;left:${x - size / 2}px;top:${y - size / 2}px`;
    btn.appendChild(ripple);
    ripple.addEventListener("animationend", () => ripple.remove());
  };

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      if (disabled) return;
      e.currentTarget.setPointerCapture(e.pointerId);

      if (isEmergency) {
        setIsHolding(true);
        holdTimer.current = setTimeout(() => {
          // Vibrate feedback on Android
          if (navigator.vibrate) navigator.vibrate([50, 30, 80]);
          triggerRipple(e);
          onPress(type);
          setIsHolding(false);
        }, holdDuration);
      } else {
        if (navigator.vibrate) navigator.vibrate(50);
        triggerRipple(e);
        onPress(type);
      }
    },
    [disabled, isEmergency, holdDuration, onPress, type]
  );

  const handlePointerUp = useCallback(() => {
    if (holdTimer.current) {
      clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
    setIsHolding(false);
  }, []);

  const btnClass = `alert-btn ${type.toLowerCase().replace("_", "-")}${isHolding ? " holding" : ""}`;
  const wrapperClass = `alert-btn-wrapper${type === "TEA_STOP" ? " full-width" : ""}`;

  return (
    <div className={wrapperClass}>
      <button
        ref={btnRef}
        className={btnClass}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        disabled={disabled}
        aria-label={`Send ${config.label} alert`}
        id={`alert-btn-${type.toLowerCase()}`}
      >
        <div className="hold-ring" />
        <span className="btn-emoji">{config.emoji}</span>
        <span className="btn-label">{config.label}</span>
        {isEmergency && (
          <span className="btn-hold-label">Hold to send</span>
        )}
      </button>
    </div>
  );
}
