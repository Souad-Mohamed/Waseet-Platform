import mongoose from "mongoose";

export enum genderType {
  male = "male",
  female = "female",
}

export enum Role {
  admin = "admin",
  user = "user",
}

export enum UserTypeEum {
  jobseeker = "jobseeker",
  employer = "employer",
  client = "client",
}

export enum AccountStatus {
  completed = "completed",
  suspend = "suspend",
  deleted = "deleted",
  pending_profile = "pending_profile",
}

export interface ILocation {
  type: "Point";
  coordinates: [number, number];
}

export enum VerificationStatus {
  pending = "pending",
  underReview = "underReview",
  verified = "verified",
  rejected = "rejected",
}

export interface IUser {
  phone: string;
  firstName: string;
  lastName: string;
  age: number;
  city: string;

  location?: ILocation;

  userType: UserTypeEum;
  accountStatus: AccountStatus;
  gender: genderType;
  verificationStatus: VerificationStatus;

  otp?: string;

  role: Role;

  profileImage?: string;
  tempProfileImage?: string;
  fcmToken?: string;
}

const usersSchema = new mongoose.Schema<IUser>(
  {
    phone: { type: String, unique: true, required: true },

    firstName: { type: String, trim: true },
    lastName: { type: String, trim: true },

    age: { type: Number },

    gender: { type: String, enum: genderType },

    city: {
      type: String,
      trim: true,
    },

    location: {
      type: {
        type: String,
        enum: ["Point"],
      },
      coordinates: {
        type: [Number],
      },
    },

    userType: { type: String, enum: UserTypeEum },
    fcmToken: { type: String },
    accountStatus: {
      type: String,
      enum: AccountStatus,
      default: AccountStatus.pending_profile,
    },

    verificationStatus: {
      type: String,
      enum: VerificationStatus,
      default: VerificationStatus.pending,
    },

    otp: { type: String },

    role: { type: String, enum: Role, default: Role.user },

    profileImage: { type: String },
    tempProfileImage: { type: String },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

// 🔥 GEO INDEX
usersSchema.index({ location: "2dsphere" });

// ================= MODEL =================
const userModel =
  mongoose.models.User || mongoose.model<IUser>("User", usersSchema);

export default userModel;
