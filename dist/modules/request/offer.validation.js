"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateUserValidation = exports.verifyOtpSchema = exports.sendOtpSchema = void 0;
const zod_1 = __importDefault(require("zod"));
exports.sendOtpSchema = {
    body: zod_1.default.object({
        phone: zod_1.default.string().regex(/^(?:\+20|0)?1[0125][0-9]{8}$/).trim(),
    }).required()
};
exports.verifyOtpSchema = {
    body: zod_1.default.object({
        phone: zod_1.default.string().regex(/^(?:\+20|0)?1[0125][0-9]{8}$/).trim(),
        otp: zod_1.default.string().regex(/^\d{6}$/).trim(),
    }).required()
};
exports.updateUserValidation = {
    body: zod_1.default.object({
        firstName: zod_1.default.string().min(3).max(50).optional(),
        lastName: zod_1.default.string().min(3).max(50).optional(),
        age: zod_1.default.number().optional(),
        gender: zod_1.default.enum(["male", "female"]).optional(),
        city: zod_1.default.string().optional(),
        location: zod_1.default.string().optional(),
        type: zod_1.default.enum(["jobseeker", "employer", "client"]).optional(),
        bio: zod_1.default.string().optional(),
        profileImage: zod_1.default.string().optional(),
        filename: zod_1.default.string().optional(),
        originalname: zod_1.default.string().optional(),
    })
};
