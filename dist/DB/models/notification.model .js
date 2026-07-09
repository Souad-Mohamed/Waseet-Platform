"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationType = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
var NotificationType;
(function (NotificationType) {
    NotificationType["job_accepted"] = "job_accepted";
    NotificationType["job_rejected"] = "job_rejected";
    NotificationType["new_message"] = "new_message";
    NotificationType["profile_update"] = "profile_update";
    NotificationType["general"] = "general";
})(NotificationType || (exports.NotificationType = NotificationType = {}));
const notificationSchema = new mongoose_1.default.Schema({
    userId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    type: { type: String, enum: Object.values(NotificationType), default: NotificationType.general },
    isRead: { type: Boolean, default: false },
    data: { type: mongoose_1.default.Schema.Types.Mixed, default: {} },
}, { timestamps: true });
const notificationModel = mongoose_1.default.models.Notification || mongoose_1.default.model("Notification", notificationSchema);
exports.default = notificationModel;
