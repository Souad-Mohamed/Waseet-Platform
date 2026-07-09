"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Language = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
var Language;
(function (Language) {
    Language["arabic"] = "arabic";
    Language["english"] = "english";
})(Language || (exports.Language = Language = {}));
const userSettingsSchema = new mongoose_1.default.Schema({
    userID: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "User", required: true },
    notification: { type: Boolean, default: true },
    sound_enable: { type: Boolean, default: true },
    whatsapp_notifications: { type: Boolean, default: false },
    language: { type: String, default: "arabic" },
}, { timestamps: true });
const userSettingsModel = mongoose_1.default.models.UserSettings || mongoose_1.default.model("UserSettings", userSettingsSchema);
exports.default = userSettingsModel;
