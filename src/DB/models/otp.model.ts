import mongoose from "mongoose";

export interface IOTP {
  phone: string;
  otp: string;
  expireAt: Date;
  attempts: number;
  blockedUntil?: Date;
}

const otpSchema = new mongoose.Schema<IOTP>(
  {
    phone: {
      type: String,
      required: true,
      match: /^(?:\+20|0)?1[0125][0-9]{8}$/,
    },
    otp: {
      type: String,
      required: true,
    },
    expireAt: {
      type: Date,
      required: true,
    },

    attempts: {
      type: Number,
      default: 0,
    },

    blockedUntil: {
      type: Date,
    },
  },
  { timestamps: true }
);

// Auto delete after expireAt
otpSchema.index({ expireAt: 1 }, { expireAfterSeconds: 0 });

const otpModel =
  mongoose.models.OTP || mongoose.model<IOTP>("OTP", otpSchema);

export default otpModel;