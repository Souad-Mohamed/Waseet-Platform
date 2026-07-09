"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.VerificationStatus = exports.AccountStatus = exports.UserTypeEum = exports.Role = exports.genderType = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
var genderType;
(function (genderType) {
    genderType["male"] = "male";
    genderType["female"] = "female";
})(genderType || (exports.genderType = genderType = {}));
var Role;
(function (Role) {
    Role["admin"] = "admin";
    Role["user"] = "user";
})(Role || (exports.Role = Role = {}));
var UserTypeEum;
(function (UserTypeEum) {
    UserTypeEum["jobseeker"] = "jobseeker";
    UserTypeEum["employer"] = "employer";
    UserTypeEum["client"] = "client";
})(UserTypeEum || (exports.UserTypeEum = UserTypeEum = {}));
var AccountStatus;
(function (AccountStatus) {
    AccountStatus["completed"] = "completed";
    AccountStatus["suspend"] = "suspend";
    AccountStatus["deleted"] = "deleted";
    AccountStatus["pending_profile"] = "pending_profile";
})(AccountStatus || (exports.AccountStatus = AccountStatus = {}));
var VerificationStatus;
(function (VerificationStatus) {
    VerificationStatus["pending"] = "pending";
    VerificationStatus["underReview"] = "underReview";
    VerificationStatus["verified"] = "verified";
    VerificationStatus["rejected"] = "rejected";
})(VerificationStatus || (exports.VerificationStatus = VerificationStatus = {}));
const usersSchema = new mongoose_1.default.Schema({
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
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
});
usersSchema.index({ location: "2dsphere" });
const userModel = mongoose_1.default.models.User || mongoose_1.default.model("User", usersSchema);
exports.default = userModel;
