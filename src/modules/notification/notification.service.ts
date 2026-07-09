import { NextFunction, Request, Response } from "express";
import mongoose, { Types } from "mongoose";


import userModel from "../../DB/models/user.model";
import userSettingsModel from "../../DB/models/userSeting.model";


import { userRepository } from "../../DB/repositories/user.repository";
import { SettingRepository } from "../../DB/repositories/setting.repository";

import AppError from "../../utils/classError";
import notificationModel, { NotificationType } from "../../DB/models/notification.model ";
import { notificationRepository } from "../../DB/repositories/notification.repository";
import { sendFCMNotification } from "../../service/sendFCMNotification";
import { sendWhatsAppNotification } from "../../service/sendwhatsApp";


interface SendNotificationOptions {
  userId: string | Types.ObjectId;
  phone: string;
  fcmToken?: string;
  title: string;
  body: string;
  type?: NotificationType;
  data?: Record<string, any>;
}

class NotificationService {
  private _notifRepo = new notificationRepository(notificationModel);
  private _userModel = new userRepository(userModel);
  private _settingsModel = new SettingRepository(userSettingsModel);

  // ============ SEND Notification (DB + FCM + WhatsApp) ============
  sendNotification = async (req: Request, res: Response, next: NextFunction) => {
    const phone = req.decoded?.phone;
    const { userId, fcmToken, title, body, type = NotificationType.general, data } = req.body;

    // 1️⃣ Save to DB دايمًا
    await this._notifRepo.create({
      userId,
      title,
      body,
      type,
      isRead: false,
      data: data ?? {},
    });

    const settings = await this._settingsModel.findOne({ userID: userId });

    // 2️⃣ FCM Push
if (settings?.notification && fcmToken) {
  try {
    await sendFCMNotification({ token: fcmToken, title, body, data });
  } catch (error) {
    console.error("FCM notification failed, continuing...", error);
  }
}

// 3️⃣ WhatsApp
if (settings?.whatsapp_notifications) {
  try {
    await sendWhatsAppNotification(userId.toString(), phone, `${title}\n${body}`);
  } catch (error) {
    console.error("WhatsApp notification failed, continuing...", error);
  }
}
  };

  // ============ GET Notifications ============
  getNotifications = async (req: Request, res: Response, next: NextFunction) => {
    const phone = req.decoded?.phone;

    const user = await this._userModel.findOne({ phone });
    if (!user) throw new AppError("User not found", 404);

    const notifications = await this._notifRepo.find({ userId: user._id });

    return res.status(200).json({
      success: true,
      notifications,
    });
  };

 
  // ============ MARK ALL AS READ ============
  markAllAsRead = async (req: Request, res: Response, next: NextFunction) => {
    const phone = req.decoded?.phone;

    const user = await this._userModel.findOne({ phone });
    if (!user) throw new AppError("User not found", 404);

    await this._notifRepo.updateMany(
      { userId: user._id, isRead: false },
      { isRead: true }
    );

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read",
    });
  };
}

export default new NotificationService();