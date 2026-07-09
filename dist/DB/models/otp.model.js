"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const otpSchema = new mongoose_1.default.Schema({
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
}, { timestamps: true });
otpSchema.index({ expireAt: 1 }, { expireAfterSeconds: 0 });
const otpModel = mongoose_1.default.models.OTP || mongoose_1.default.model("OTP", otpSchema);
exports.default = otpModel;
