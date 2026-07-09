

import admin from "firebase-admin";
import service_account from "../../config/graduation-20ad3-firebase-adminsdk-fbsvc-d2a3e94fbe.json";

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(service_account as admin.ServiceAccount),
  });
}

interface SendFCMOptions {
  token: string;
  title: string;
  body: string;
  data?: Record<string, string>;
}

// export const sendFCMNotification = async ({
//   token,
//   title,
//   body,
//   data,
// }: SendFCMOptions): Promise<void> => {
//   if (!token) return;

//   await admin.messaging().send({
//     token,
//     notification: { title, body },
//     android: {
//       priority: "high",
//       notification: {
//         sound: "default",
//         clickAction: "FLUTTER_NOTIFICATION_CLICK",
//       },
//     },
//     apns: {
//       payload: {


export const sendFCMNotification = async ({
  token,
  title,
  body,
  data,
}: SendFCMOptions): Promise<void> => {
  if (!token) return;

  try {
    await admin.messaging().send({
      token,
      notification: { title, body },
      android: {
        priority: "high",
        notification: {
          sound: "default",
          clickAction: "FLUTTER_NOTIFICATION_CLICK",
        },
      },
      apns: {
        payload: {
          aps: {
            sound: "default",
            badge: 1,
          },
        },
      },
      ...(data && {
        data: Object.fromEntries(
          Object.entries(data).map(([k, v]) => [k, String(v)])
        ),
      }),
    });
  } catch (error) {
    // ✅ لو FCM فشل متوقفيش الـ flow كله
    console.error("FCM send failed:", error);
  }
};