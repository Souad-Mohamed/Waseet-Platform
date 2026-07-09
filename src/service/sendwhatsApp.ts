// import twilio from "twilio";

// export const sendWhatsAppOTP = async (phone: string, otp: string) => {
//   const accountSid = process.env.TWILIO_SID;
//   const authToken = process.env.TWILIO_AUTH_TOKEN;

//   const client = twilio(accountSid, authToken);

//   const message = await client.messages.create({
//     from: process.env.TWILIO_WHATSAPP_FROM!,
//     to: `whatsapp:${phone}`,
//     body: `Test OTP: ${otp}`,
//   });
// };
// service/sendwhatsApp.ts
import twilio from "twilio";

import userModel from "../DB/models/user.model";
import { userRepository } from "../DB/repositories/user.repository";
import userSettingsModel from "../DB/models/userSeting.model";
import { SettingRepository } from "../DB/repositories/setting.repository";

const _settingsRepo = new SettingRepository(userSettingsModel);
const _userRepo = new userRepository(userModel);

export const sendWhatsAppOTP = async (phone: string, otp: string) => {
  const client = twilio(process.env.TWILIO_SID, process.env.TWILIO_AUTH_TOKEN);

  await client.messages.create({
    from: process.env.TWILIO_WHATSAPP_FROM!,
    to: `whatsapp:${phone}`,
    body: `Test OTP: ${otp}`,
  });
};

export const sendWhatsAppNotification = async (
  userId: string,
  phone: string,
  message: string
) => {
  // ✅ استخدام repository مش Model مباشرة
  const settings = await _settingsRepo.findOne({ userID: userId });

  if (!settings?.whatsapp_notifications) return;

  const client = twilio(process.env.TWILIO_SID, process.env.TWILIO_AUTH_TOKEN);

  await client.messages.create({
    from: process.env.TWILIO_WHATSAPP_FROM!,
    to: `whatsapp:${phone}`,
    body: message,
  });
};