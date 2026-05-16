import { NextResponse } from "next/server";
import { getAdminDb, getAdminMessaging } from "@/lib/firebase-admin";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { tripCode, alertType, senderNickname, alertId, isRepeat } = body;

    if (!tripCode || !alertType || !senderNickname || !alertId) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    // Fetch all FCM tokens for this trip
    const membersSnap = await getAdminDb()
      .collection("trips")
      .doc(tripCode)
      .collection("members")
      .get();

    const tokens: string[] = [];
    membersSnap.forEach((doc) => {
      const token = doc.data().fcmToken;
      if (token) tokens.push(token);
    });

    if (tokens.length === 0) {
      return NextResponse.json({ sent: 0 });
    }

    const isEmergency = alertType === "STOP" || alertType === "HELP";
    const alertLabel =
      alertType === "TEA_STOP" ? "TEA STOP" : alertType;
    const repeatSuffix = isEmergency ? ` ${alertLabel} ${alertLabel}` : "";
    const title = `🚨 ${senderNickname}: ${alertLabel}${repeatSuffix}`;
    const notifBody = isRepeat
      ? `⚠️ Not yet acknowledged — press RIDEALERT to confirm`
      : `Tap to open RideAlert and acknowledge`;

    // Send FCM multicast
    const messagePromises = tokens.map((token) =>
      getAdminMessaging().send({
        token,
        notification: { title, body: notifBody },
        android: {
          priority: isEmergency ? "high" : "normal",
          notification: {
            channelId: isEmergency
              ? "ridealert-emergency"
              : "ridealert-general",
            sound: "default",
            vibrateTimingsMillis: isEmergency
              ? [0, 300, 100, 300, 100, 300]
              : [0, 200],
            tag: `alert-${alertId}`,
          },
        },
        apns: {
          headers: {
            "apns-priority": isEmergency ? "10" : "5",
          },
          payload: {
            aps: {
              alert: { title, body: notifBody },
              sound: "default",
              badge: 1,
              "content-available": 1,
            },
          },
        },
        webpush: {
          headers: {
            Urgency: isEmergency ? "high" : "normal",
          },
          notification: {
            title,
            body: notifBody,
            requireInteraction: isEmergency,
            vibrate: isEmergency
              ? [300, 100, 300, 100, 300, 100, 300]
              : [200, 100, 200],
            tag: `ridealert-${alertId}`,
            renotify: true,
            silent: false,
          },
          fcmOptions: {
            link: "/dashboard",
          },
        },
        data: {
          alertId,
          alertType,
          tripCode,
          senderNickname,
          timestamp: Date.now().toString(),
        },
      })
    );

    const results = await Promise.allSettled(messagePromises);
    const successCount = results.filter((r) => r.status === "fulfilled").length;

    // Schedule repeat bursts for emergency alerts (STOP / HELP)
    if (isEmergency && !isRepeat) {
      scheduleRepeatBursts(tripCode, alertId, alertType, senderNickname);
    }

    return NextResponse.json({ sent: successCount, total: tokens.length });
  } catch (err) {
    console.error("send-notification error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Schedule 3 repeat notifications at 8s intervals, stopping when acknowledged
function scheduleRepeatBursts(
  tripCode: string,
  alertId: string,
  alertType: string,
  senderNickname: string
) {
  let attempt = 0;
  const maxAttempts = 3;
  const intervalMs = 8000;

  const sendRepeat = async () => {
    attempt++;
    if (attempt > maxAttempts) return;

    // Check if already acknowledged
    const alertDoc = await getAdminDb()
      .collection("trips")
      .doc(tripCode)
      .collection("alerts")
      .doc(alertId)
      .get();

    if (!alertDoc.exists || alertDoc.data()?.acknowledged) return;

    // Fire repeat notification
    await fetch(
      `${process.env.NEXT_PUBLIC_APP_URL || ""}/api/send-notification`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tripCode,
          alertType,
          senderNickname,
          alertId,
          isRepeat: true,
        }),
      }
    ).catch(console.error);

    if (attempt < maxAttempts) {
      setTimeout(sendRepeat, intervalMs);
    }
  };

  setTimeout(sendRepeat, intervalMs);
}
