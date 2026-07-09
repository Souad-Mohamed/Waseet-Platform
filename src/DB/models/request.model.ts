import mongoose, { Types } from "mongoose";
import { ILocation } from "./user.model";

export enum RequestStatus {
  pending = "pending",
  underReview = "underReview",
  inProgress = "inProgress",
  completed = "completed",
  canceled = "canceled",
}

export interface IRequest {
  clientID: Types.ObjectId;
  jobID: Types.ObjectId;
  title: string;
  description: string;
  location: ILocation;
  requestStatus: RequestStatus;
  deleteAt?: Date;
  acceptedAt?: Date;
}

const requestSchema = new mongoose.Schema<IRequest>(
  {
    clientID: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    jobID: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Jobs",
      required: true,
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    location: {
      type: {
        type: String,
        enum: ["Point"],
      },
      coordinates: {
        type: [Number],
      },
    },
    requestStatus: {
      type: String,
      enum: RequestStatus,
      default: RequestStatus.pending,
    },
    deleteAt: {
      type: Date,
      default: null,
    },
    acceptedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

requestSchema.index({ deleteAt: 1 }, { expireAfterSeconds: 0 });

const requestModel =
  mongoose.models.Request || mongoose.model<IRequest>("Request", requestSchema);

export default requestModel;
