import mongoose, { Types } from "mongoose";

export enum Language {
  arabic = "arabic",
  english = "english",
}

export interface IUserSettings {
  userID: Types.ObjectId;
  notification: boolean;
  sound_enable: boolean;
  whatsapp_notifications: boolean;
  language: string;
}

const userSettingsSchema = new mongoose.Schema<IUserSettings>(
  {
    userID: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    notification: { type: Boolean, default: true },
    sound_enable: { type: Boolean, default: true },
    whatsapp_notifications: { type: Boolean, default: false },
    language: { type: String, default: "arabic" },
  },
  { timestamps: true }
);

const userSettingsModel = mongoose.models.UserSettings || mongoose.model<IUserSettings>("UserSettings", userSettingsSchema);

export default userSettingsModel;