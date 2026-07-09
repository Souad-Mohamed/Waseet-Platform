// import mongoose, { Types } from "mongoose";

// export enum PaymentStatus {
//   pending = "pending",
//   success = "success",
//   failed  = "failed",
// }

// export enum PaymentMethod {
//   card          = "card",
//   vodafone_cash = "vodafone_cash",
//   orange_money  = "orange_money",
// }

// export interface IPaymentOrder {
//   employerId:     Types.ObjectId;
//   planId:         Types.ObjectId;
//   amount:         number;         // بالجنيه المصري
//   currency:       string;         // "EGP"
//   status:         PaymentStatus;
//   method?:        PaymentMethod;
//   paymobOrderId?: string;         // Paymob Order ID — يُستخدم في الـ Webhook
//   paymobTxnId?:   string;         // Transaction ID بعد اكتمال الدفع
//   walletCharged:  boolean;        // حماية من Duplicate Webhooks
// }

// const paymentOrderSchema = new mongoose.Schema<IPaymentOrder>(
//   {
//     employerId: {
//       type:     mongoose.Schema.Types.ObjectId,
//       ref:      "Employer",
//       required: true,
//     },
//     planId: {
//       type:     mongoose.Schema.Types.ObjectId,
//       ref:      "SubscriptionPlan",
//       required: true,
//     },
//     amount:   { type: Number, required: true },
//     currency: { type: String, default: "EGP" },
//     status:   { type: String, enum: PaymentStatus, default: PaymentStatus.pending },
//     method:   { type: String, enum: PaymentMethod },

//     paymobOrderId: { type: String, index: true }, // index لأن الـ Webhook بيستعلم بيه
//     paymobTxnId:   { type: String },

//     walletCharged: { type: Boolean, default: false },
//   },
//   { timestamps: true }
// );

// const paymentOrderModel =
//   mongoose.models.PaymentOrder ||
//   mongoose.model<IPaymentOrder>("PaymentOrder", paymentOrderSchema);

// export default paymentOrderModel;



import mongoose, { Types } from "mongoose";

export enum PaymentStatus {
  pending = "pending",
  success = "success",
  failed  = "failed",
}

export enum PaymentMethod {
  card          = "card",
  vodafone_cash = "vodafone_cash",
  orange_money  = "orange_money",
}

export enum PaymentOwnerType {
  employer = "employer",
  seeker   = "seeker",
}

export interface IPaymentOrder {
  ownerType:      PaymentOwnerType;
  employerId?:    Types.ObjectId;   // خاص بالـ employer
  seekerId?:      Types.ObjectId;   // خاص بالـ seeker
  planId?:        Types.ObjectId;   // خاص بالـ employer فقط — الـ seeker مالوش plan
  amount:         number;
  currency:       string;
  status:         PaymentStatus;
  method?:        PaymentMethod;
  paymobOrderId?: string;
  paymobTxnId?:   string;
  walletCharged:  boolean;
}

const paymentOrderSchema = new mongoose.Schema<IPaymentOrder>(
  {
    ownerType: {
      type:     String,
      enum:     PaymentOwnerType,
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
    planId: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      "SubscriptionPlan",
      required: false,
    },
    amount:        { type: Number, required: true },
    currency:      { type: String, default: "EGP" },
    status:        { type: String, enum: PaymentStatus, default: PaymentStatus.pending },
    method:        { type: String, enum: PaymentMethod },
    paymobOrderId: { type: String, index: true },
    paymobTxnId:   { type: String },
    walletCharged: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const paymentOrderModel =
  mongoose.models.PaymentOrder ||
  mongoose.model<IPaymentOrder>("PaymentOrder", paymentOrderSchema);

export default paymentOrderModel;