import mongoose, { Types } from "mongoose";

export enum OfferStatus {
  pending = "pending",
  accepted = "accepted",
  rejected = "rejected",
}

export interface IOffer {
  requestID: Types.ObjectId;
  seekerID: Types.ObjectId;
  price: number;
  description?: string;
  offerStatus: OfferStatus;
}

const offerSchema = new mongoose.Schema<IOffer>(
  {
    requestID: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Request",
      required: true,
    },
    seekerID: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Seeker",
      required: true,
    },
    price: { type: Number, required: true },
    description: { type: String },
    offerStatus: { type: String, enum: OfferStatus, default: OfferStatus.pending }
  },
  { timestamps: true }
);

const offerModel = mongoose.models.Offer || mongoose.model<IOffer>("Offer", offerSchema);

export default offerModel;
