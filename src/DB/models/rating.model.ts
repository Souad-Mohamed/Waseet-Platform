import mongoose, { Types } from "mongoose";

export enum ReviewerRole {
  client = "client",
  employer = "employer",
}

export interface IRating {
  requestID: Types.ObjectId;
  reviewerID: Types.ObjectId;
  reviewedID: Types.ObjectId; // seekerId

  reviewerRole: ReviewerRole;

  rating: number;
  comment?: string;

  isEdited?: boolean;
  isAnonymous?: boolean;
}

const ratingSchema = new mongoose.Schema<IRating>(
  {
    requestID: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Request",
      required: true,
    },

    reviewerID: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    reviewedID: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Seeker",
      required: true,
      index: true,
    },

    reviewerRole: {
      type: String,
      enum: Object.values(ReviewerRole),
      required: true,
    },

    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },

    comment: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    isEdited: {
      type: Boolean,
      default: false,
    },

    isAnonymous: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// 🔥 FIX: منع التكرار بشكل صحيح
ratingSchema.index(
  { requestID: 1, reviewerID: 1, reviewedID: 1, reviewerRole: 1 },
  { unique: true }
);

const ratingModel =
  mongoose.models.Rating || mongoose.model<IRating>("Rating", ratingSchema);

export default ratingModel;