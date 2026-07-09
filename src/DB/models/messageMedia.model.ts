// messageMedia.model.ts
import mongoose, { Types } from "mongoose";

export enum MediaType {
  img = "img",
  video = "video",
}

export interface IMessageMedia {
  messageID: Types.ObjectId;
  mediaType: MediaType;
  mediaURL: string;
}

const messageMediaSchema = new mongoose.Schema<IMessageMedia>(
  {
    messageID: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      required: true,
    },
    mediaType: {
      type: String,
      enum: Object.values(MediaType),
      required: true,
    },
    mediaURL: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

const messageMediaModel =
  mongoose.models.MessageMedia ||
  mongoose.model<IMessageMedia>("MessageMedia", messageMediaSchema);

export default messageMediaModel;