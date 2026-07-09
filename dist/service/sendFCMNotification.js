"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendFCMNotification = void 0;
const firebase_admin_1 = __importDefault(require("firebase-admin"));
const graduation_20ad3_firebase_adminsdk_fbsvc_d2a3e94fbe_json_1 = __importDefault(require("../../config/graduation-20ad3-firebase-adminsdk-fbsvc-d2a3e94fbe.json"));
if (!firebase_admin_1.default.apps.length) {
    firebase_admin_1.default.initializeApp({
        credential: firebase_admin_1.default.credential.cert(graduation_20ad3_firebase_adminsdk_fbsvc_d2a3e94fbe_json_1.default),
    });
}
const sendFCMNotification = async ({ token, title, body, data, }) => {
    if (!token)
        return;
    try {
        await firebase_admin_1.default.messaging().send({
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
                data: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)])),
            }),
        });
    }
    catch (error) {
        console.error("FCM send failed:", error);
    }
};
exports.sendFCMNotification = sendFCMNotification;
