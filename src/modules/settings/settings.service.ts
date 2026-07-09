import { NextFunction, Request, Response } from "express";

import userModel from "../../DB/models/user.model";
import { userRepository } from "../../DB/repositories/user.repository";
import { SettingRepository } from "../../DB/repositories/setting.repository";
import AppError from "../../utils/classError";
import userSettingsModel from "../../DB/models/userSeting.model";
import { UpdateSettingsSchemaType } from "./settings.validation";
import { sendWhatsAppNotification } from "../../service/sendwhatsApp";

class SettingsService {
  private _settingsModel = new SettingRepository(userSettingsModel);
  private _userModel = new userRepository(userModel);

  // ============ GET Settings ============
  getSettings = async (req: Request, res: Response, next: NextFunction) => {
    const phone = req.decoded?.phone;

    const user = await this._userModel.findOne({ phone });
    if (!user) throw new AppError("User not found", 404);

    // auto-create default settings لو مش موجودة
    let settings = await this._settingsModel.findOne({ userID: user._id });

    if (!settings) {
      settings = await this._settingsModel.create({
        userID: user._id,
        notification: true,
        sound_enable: true,
        whatsapp_notifications: false,
        language: "arabic",
      });
    }

    return res.status(200).json({
      success: true,
      settings: {
        notification: settings.notification,
        sound_enable: settings.sound_enable,
        whatsapp_notifications: settings.whatsapp_notifications,
        language: settings.language,
      },
    });
  };

  // ============ UPDATE Settings ============
 

updateSettings = async (req: Request, res: Response, next: NextFunction) => {
  const phone = req.decoded?.phone;

  const user = await this._userModel.findOne({ phone });
  if (!user) throw new AppError("User not found", 404);

  const { notification, sound, whatsapp_notifications }: UpdateSettingsSchemaType = req.body;

  // ✅ لو حابة تفعّل WhatsApp — تأكد إن عنده phone
  if (whatsapp_notifications === true && !user.phone) {
    throw new AppError("Phone number is required to enable WhatsApp notifications", 400);
  }

  const updatedSettings = await this._settingsModel.findOneAndUpdate(
    { userID: user._id },
    {
      ...(notification !== undefined && { notification }),
      ...(sound !== undefined && { sound_enable: sound }),
      ...(whatsapp_notifications !== undefined && { whatsapp_notifications }),
    },
    { new: true, upsert: true }
  );

  // ✅ لو فعّلت WhatsApp ابعتيله رسالة تأكيد
  if (whatsapp_notifications === true && user.phone) {
    await sendWhatsAppNotification(
      user._id.toString(),
      user.phone,
      "✅ تم تفعيل إشعارات WhatsApp بنجاح"
    );
  }

  return res.status(200).json({
    success: true,
    message: "Settings updated successfully",
    settings: {
      notification: updatedSettings?.notification,
      sound_enable: updatedSettings?.sound_enable,
      whatsapp_notifications: updatedSettings?.whatsapp_notifications,
      language: updatedSettings?.language,
    },
  });
};
}

export default new SettingsService();