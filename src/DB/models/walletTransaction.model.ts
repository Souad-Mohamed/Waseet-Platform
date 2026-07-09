import mongoose, { Types } from "mongoose";

export enum TransactionType {
  // ======= Employer =======
  subscription_charge = "subscription_charge",
  phone_view_deduct   = "phone_view_deduct",
  // ======= Seeker =========
  offer_deduct        = "offer_deduct",
  top_up              = "top_up",
  // ======= مشترك ==========
  refund              = "refund",
}

export enum TransactionStatus {
  success = "success",
  failed  = "failed",
  pending = "pending",
}

export interface IWalletTransactionMeta {
  planId?:     Types.ObjectId;
  seekerId?:   Types.ObjectId;
  offerId?:    Types.ObjectId;
  requestId?:  Types.ObjectId;
  paymentRef?: string;
}

export interface IWalletTransaction {
  walletId:      Types.ObjectId;
  employerId?:   Types.ObjectId;
  seekerId?:     Types.ObjectId;
  type:          TransactionType;
  amount:        number;
  balanceBefore: number;
  balanceAfter:  number;
  status:        TransactionStatus;
  meta?:         IWalletTransactionMeta;
}

const walletTransactionSchema = new mongoose.Schema<IWalletTransaction>(
  {
    walletId: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      "Wallet",
      required: true,
    },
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
    type:          { type: String, enum: TransactionType, required: true },
    amount:        { type: Number, required: true },
    balanceBefore: { type: Number, required: true },
    balanceAfter:  { type: Number, required: true },
    status: {
      type:    String,
      enum:    TransactionStatus,
      default: TransactionStatus.success,
    },
    meta: {
      planId:     { type: mongoose.Schema.Types.ObjectId, ref: "SubscriptionPlan" },
      seekerId:   { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      offerId:    { type: mongoose.Schema.Types.ObjectId, ref: "Offer" },
      requestId:  { type: mongoose.Schema.Types.ObjectId, ref: "Request" },
      paymentRef: { type: String },
    },
  },
  { timestamps: true }
);

walletTransactionSchema.index({ employerId: 1, createdAt: -1 });
walletTransactionSchema.index({ seekerId: 1,   createdAt: -1 });

const walletTransactionModel =
  mongoose.models.WalletTransaction ||
  mongoose.model<IWalletTransaction>("WalletTransaction", walletTransactionSchema);

export default walletTransactionModel;