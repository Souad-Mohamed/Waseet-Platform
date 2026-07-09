import mongoose from "mongoose";

export interface ISubscriptionPlan {
  name:         string;
  price:        number;   // بالجنيه المصري
  credits:      number;   // عدد مشاهدات الأرقام
  durationDays: number;   // مدة صلاحية الباقة
  isActive:     boolean;
}

const subscriptionPlanSchema = new mongoose.Schema<ISubscriptionPlan>(
  {
    name:         { type: String, required: true, trim: true },
    price:        { type: Number, required: true },
    credits:      { type: Number, required: true },
    durationDays: { type: Number, required: true },
    isActive:     { type: Boolean, default: true },
  },
  { timestamps: true }
);

const subscriptionPlanModel =
  mongoose.models.SubscriptionPlan ||
  mongoose.model<ISubscriptionPlan>("SubscriptionPlan", subscriptionPlanSchema);

export default subscriptionPlanModel;
