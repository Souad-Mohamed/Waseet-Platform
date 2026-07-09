"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const user_model_1 = __importDefault(require("../../DB/models/user.model"));
const userSeting_model_1 = __importDefault(require("../../DB/models/userSeting.model"));
const user_repository_1 = require("../../DB/repositories/user.repository");
const setting_repository_1 = require("../../DB/repositories/setting.repository");
const classError_1 = __importDefault(require("../../utils/classError"));
const notification_model_1 = __importStar(require("../../DB/models/notification.model "));
const notification_repository_1 = require("../../DB/repositories/notification.repository");
const sendFCMNotification_1 = require("../../service/sendFCMNotification");
const sendwhatsApp_1 = require("../../service/sendwhatsApp");
class NotificationService {
    _notifRepo = new notification_repository_1.notificationRepository(notification_model_1.default);
    _userModel = new user_repository_1.userRepository(user_model_1.default);
    _settingsModel = new setting_repository_1.SettingRepository(userSeting_model_1.default);
    sendNotification = async (req, res, next) => {
        const phone = req.decoded?.phone;
        const { userId, fcmToken, title, body, type = notification_model_1.NotificationType.general, data } = req.body;
        await this._notifRepo.create({
            userId,
            title,
            body,
            type,
            isRead: false,
            data: data ?? {},
        });
        const settings = await this._settingsModel.findOne({ userID: userId });
        if (settings?.notification && fcmToken) {
            try {
                await (0, sendFCMNotification_1.sendFCMNotification)({ token: fcmToken, title, body, data });
            }
            catch (error) {
                console.error("FCM notification failed, continuing...", error);
            }
        }
        if (settings?.whatsapp_notifications) {
            try {
                await (0, sendwhatsApp_1.sendWhatsAppNotification)(userId.toString(), phone, `${title}\n${body}`);
            }
            catch (error) {
                console.error("WhatsApp notification failed, continuing...", error);
            }
        }
    };
    getNotifications = async (req, res, next) => {
        const phone = req.decoded?.phone;
        const user = await this._userModel.findOne({ phone });
        if (!user)
            throw new classError_1.default("User not found", 404);
        const notifications = await this._notifRepo.find({ userId: user._id });
        return res.status(200).json({
            success: true,
            notifications,
        });
    };
    markAllAsRead = async (req, res, next) => {
        const phone = req.decoded?.phone;
        const user = await this._userModel.findOne({ phone });
        if (!user)
            throw new classError_1.default("User not found", 404);
        await this._notifRepo.updateMany({ userId: user._id, isRead: false }, { isRead: true });
        return res.status(200).json({
            success: true,
            message: "All notifications marked as read",
        });
    };
}
exports.default = new NotificationService();
