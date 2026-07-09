import mongoose, { Types } from "mongoose";
import { VerificationStatus } from "./user.model";

export interface IUserVerification {
  userID: Types.ObjectId;

  nationalIDImage: string;

  commercialRegisterImage?: string | null;

  status: VerificationStatus;
}

const userVerificationSchema = new mongoose.Schema<IUserVerification>(
   {
    userID: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    nationalIDImage: { type: String, required: true },

    commercialRegisterImage: { type: String},

    status: {
      type: String,
      enum: VerificationStatus,
      default: VerificationStatus.pending,
    },
  },
  { timestamps: true }
);

const userVerificationModel = mongoose.models.UserVerification ||mongoose.model<IUserVerification>("UserVerification", userVerificationSchema);

export default userVerificationModel;