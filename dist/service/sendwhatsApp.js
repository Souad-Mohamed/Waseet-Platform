"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendWhatsAppNotification = exports.sendWhatsAppOTP = void 0;
const twilio_1 = __importDefault(require("twilio"));
const user_model_1 = __importDefault(require("../DB/models/user.model"));
const user_repository_1 = require("../DB/repositories/user.repository");
const userSeting_model_1 = __importDefault(require("../DB/models/userSeting.model"));
const setting_repository_1 = require("../DB/repositories/setting.repository");
const _settingsRepo = new setting_repository_1.SettingRepository(userSeting_model_1.default);
const _userRepo = new user_repository_1.userRepository(user_model_1.default);
const sendWhatsAppOTP = async (phone, otp) => {
    const client = (0, twilio_1.default)(process.env.TWILIO_SID, process.env.TWILIO_AUTH_TOKEN);
    await client.messages.create({
        from: process.env.TWILIO_WHATSAPP_FROM,
        to: `whatsapp:${phone}`,
        body: `Test OTP: ${otp}`,
    });
};
exports.sendWhatsAppOTP = sendWhatsAppOTP;
const sendWhatsAppNotification = async (userId, phone, message) => {
    const settings = await _settingsRepo.findOne({ userID: userId });
    if (!settings?.whatsapp_notifications)
        return;
    const client = (0, twilio_1.default)(process.env.TWILIO_SID, process.env.TWILIO_AUTH_TOKEN);
    await client.messages.create({
        from: process.env.TWILIO_WHATSAPP_FROM,
        to: `whatsapp:${phone}`,
        body: message,
    });
};
exports.sendWhatsAppNotification = sendWhatsAppNotification;
