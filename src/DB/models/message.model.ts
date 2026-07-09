// // message.model.ts
import mongoose, { Types } from "mongoose";

export interface IMessage {
  chatID: Types.ObjectId;
  senderID: Types.ObjectId;
  message?: string;       // ✅ optional — ممكن يبعت صورة من غير نص
  seen: boolean;
  hasMedia: boolean;      // ✅ flag سريع من غير populate
}

const messageSchema = new mongoose.Schema<IMessage>(
  {
    chatID: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Chat",
      required: true,
    },
    senderID: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    message: {
      type: String,
      trim: true,
      // ✅ مش required لأن ممكن يبعت ميديا بس
    },
    seen: {
      type: Boolean,
      default: false,
    },
    hasMedia: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// ✅ validation — لازم يكون فيه نص أو ميديا
messageSchema.pre("validate", function (next) {
  if (!this.message && !this.hasMedia) {
    return next(new Error("Message must have text or media"));
  }
  next();
});

const messageModel =
  mongoose.models.Message ||
  mongoose.model<IMessage>("Message", messageSchema);

export default messageModel;