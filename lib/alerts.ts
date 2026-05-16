import {
  collection,
  addDoc,
  updateDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db } from "./firebase";

export type AlertType = "STOP" | "HELP" | "FUEL" | "WAIT" | "TEA_STOP";

export interface Alert {
  id: string;
  type: AlertType;
  senderNickname: string;
  senderDeviceId: string;
  timestamp: Timestamp | null;
  acknowledged: boolean;
  acknowledgedBy: string | null;
  acknowledgedAt: Timestamp | null;
}

export const ALERT_CONFIG: Record<
  AlertType,
  { label: string; emoji: string; color: string; isEmergency: boolean }
> = {
  STOP: { label: "STOP", emoji: "🛑", color: "#FF1744", isEmergency: true },
  HELP: { label: "HELP", emoji: "🆘", color: "#FF6D00", isEmergency: true },
  FUEL: { label: "FUEL", emoji: "⛽", color: "#FFD600", isEmergency: false },
  WAIT: { label: "WAIT", emoji: "⏳", color: "#00BCD4", isEmergency: false },
  TEA_STOP: {
    label: "TEA STOP",
    emoji: "🍵",
    color: "#76FF03",
    isEmergency: false,
  },
};

export async function sendAlert(
  tripCode: string,
  nickname: string,
  deviceId: string,
  type: AlertType
): Promise<string> {
  const alertsRef = collection(db, "trips", tripCode, "alerts");
  const docRef = await addDoc(alertsRef, {
    type,
    senderNickname: nickname,
    senderDeviceId: deviceId,
    timestamp: serverTimestamp(),
    acknowledged: false,
    acknowledgedBy: null,
    acknowledgedAt: null,
  });
  return docRef.id;
}

export async function acknowledgeAlert(
  tripCode: string,
  alertId: string,
  nickname: string
): Promise<void> {
  const alertRef = doc(db, "trips", tripCode, "alerts", alertId);
  await updateDoc(alertRef, {
    acknowledged: true,
    acknowledgedBy: nickname,
    acknowledgedAt: serverTimestamp(),
  });
}

export function subscribeToAlerts(
  tripCode: string,
  callback: (alerts: Alert[]) => void
): () => void {
  const alertsRef = collection(db, "trips", tripCode, "alerts");
  const q = query(alertsRef, orderBy("timestamp", "desc"), limit(20));

  const unsubscribe = onSnapshot(q, (snapshot) => {
    const alerts: Alert[] = snapshot.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Alert, "id">),
    }));
    callback(alerts);
  });

  return unsubscribe;
}
