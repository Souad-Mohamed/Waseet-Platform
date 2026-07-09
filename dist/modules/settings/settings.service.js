"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const user_model_1 = __importDefault(require("../../DB/models/user.model"));
const user_repository_1 = require("../../DB/repositories/user.repository");
const setting_repository_1 = require("../../DB/repositories/setting.repository");
const classError_1 = __importDefault(require("../../utils/classError"));
const userSeting_model_1 = __importDefault(require("../../DB/models/userSeting.model"));
const sendwhatsApp_1 = require("../../service/sendwhatsApp");
class SettingsService {
    _settingsModel = new setting_repository_1.SettingRepository(userSeting_model_1.default);
    _userModel = new user_repository_1.userRepository(user_model_1.default);
    getSettings = async (req, res, next) => {
        const phone = req.decoded?.phone;
        const user = await this._userModel.findOne({ phone });
        if (!user)
            throw new classError_1.default("User not found", 404);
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
    updateSettings = async (req, res, next) => {
        const phone = req.decoded?.phone;
        const user = await this._userModel.findOne({ phone });
        if (!user)
            throw new classError_1.default("User not found", 404);
        const { notification, sound, whatsapp_notifications } = req.body;
        if (whatsapp_notifications === true && !user.phone) {
            throw new classError_1.default("Phone number is required to enable WhatsApp notifications", 400);
        }
        const updatedSettings = await this._settingsModel.findOneAndUpdate({ userID: user._id }, {
            ...(notification !== undefined && { notification }),
            ...(sound !== undefined && { sound_enable: sound }),
            ...(whatsapp_notifications !== undefined && { whatsapp_notifications }),
        }, { new: true, upsert: true });
        if (whatsapp_notifications === true && user.phone) {
            await (0, sendwhatsApp_1.sendWhatsAppNotification)(user._id.toString(), user.phone, "✅ تم تفعيل إشعارات WhatsApp بنجاح");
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
exports.default = new SettingsService();
