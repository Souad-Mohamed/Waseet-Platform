import mongoose, { Types } from "mongoose";

export enum NotificationType {
  job_accepted = "job_accepted",
  job_rejected = "job_rejected",
  new_message = "new_message",
  profile_update = "profile_update",
  general = "general",
}

export interface INotification {
  userId: Types.ObjectId;
  title: string;
  body: string;
  type: NotificationType;
  isRead: boolean;
  data?: Record<string, any>; // extra payload (jobId, chatId, etc.)
}

const notificationSchema = new mongoose.Schema<INotification>(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    type: { type: String, enum: Object.values(NotificationType), default: NotificationType.general },
    isRead: { type: Boolean, default: false },
    data: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

const notificationModel =
  mongoose.models.Notification || mongoose.model<INotification>("Notification", notificationSchema);

export default notificationModel;