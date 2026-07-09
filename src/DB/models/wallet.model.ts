import mongoose, { Types } from "mongoose";

export enum WalletOwnerType {
  employer = "employer",
  seeker   = "seeker",
}

export interface IWallet {
  employerId?:  Types.ObjectId;
  seekerId?:    Types.ObjectId;
  ownerType:    WalletOwnerType;
  credits:      number;
  totalCharged: number;
  totalUsed:    number;
}

const walletSchema = new mongoose.Schema<IWallet>(
  {
    employerId: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      "Employer",
      required: false,
    },
    seekerId: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      "Seeker",
      required: false,
    },
    ownerType:    { type: String, enum: WalletOwnerType, required: true },
    credits:      { type: Number, default: 0 },
    totalCharged: { type: Number, default: 0 },
    totalUsed:    { type: Number, default: 0 },
  },
  { timestamps: true }
);

// sparse بدل unique عشان نسمح إن الـ field يكون null
walletSchema.index({ employerId: 1 }, { unique: true, sparse: true });
walletSchema.index({ seekerId: 1 },   { unique: true, sparse: true });

const walletModel =
  mongoose.models.Wallet || mongoose.model<IWallet>("Wallet", walletSchema);

export default walletModel;