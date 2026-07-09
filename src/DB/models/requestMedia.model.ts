import mongoose, { Types } from "mongoose";

export enum MediaType {
  img = "img",
  video = "video",
}

export interface IRequestMedia {
  requestID: Types.ObjectId;
  mediaType: MediaType;
  mediaURL: string;
  deleteAt?: Date;
}

const requestMediaSchema = new mongoose.Schema<IRequestMedia>(
  {
    requestID: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Request",
      required: true,
    },
    mediaType: { type: String, enum: MediaType, required: true },
    mediaURL: { type: String, required: true },
    deleteAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

requestMediaSchema.index(
  { deleteAt: 1 },
  { expireAfterSeconds: 0 }
);

const requestMediaModel =
  mongoose.models.RequestMedia ||
  mongoose.model<IRequestMedia>("RequestMedia", requestMediaSchema);

export default requestMediaModel;