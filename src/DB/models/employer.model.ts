import mongoose, { Types } from "mongoose";

export interface IPhoneView {
  seekerId:      Types.ObjectId;
  firstViewedAt: Date;
}

export interface IFreeViews {
  count:   number;   // كام free view اتستخدم الشهر ده
  resetAt: Date;     // أول الشهر الحالي — لما يتغير الشهر بنصفّر
}

export interface IEmployer {
  userID:       Types.ObjectId;
  bio?:         string;
  is_verified:  boolean;
  companyName?: string;
  phoneViews:   IPhoneView[];
  freeViews:    IFreeViews;
}

const employerSchema = new mongoose.Schema<IEmployer>(
  {
    userID: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      "User",
      required: true,
    },
    bio:         { type: String, trim: true },
    is_verified: { type: Boolean, default: false },
    companyName: { type: String, trim: true },

    phoneViews: [
      {
        seekerId:      { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        firstViewedAt: { type: Date, default: Date.now },
      },
    ],

    freeViews: {
      count:   { type: Number, default: 0 },
      resetAt: { type: Date,   default: () => startOfMonth(new Date()) },
    },
  },
  { timestamps: true }
);

// Helper — أول يوم في الشهر الحالي
export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

const employerModel =
  mongoose.models.Employer ||
  mongoose.model<IEmployer>("Employer", employerSchema);

export default employerModel;