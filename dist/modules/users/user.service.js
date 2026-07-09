"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const user_repository_1 = require("../../DB/repositories/user.repository");
const user_model_1 = __importStar(require("../../DB/models/user.model"));
const sendOtp_1 = require("../../service/sendOtp");
const hash_1 = require("../../utils/hash");
const otp_repository_1 = require("../../DB/repositories/otp.repository");
const otp_model_1 = __importDefault(require("../../DB/models/otp.model"));
const sendwhatsApp_1 = require("../../service/sendwhatsApp");
const token_1 = require("../../utils/token");
const uuid_1 = require("uuid");
const classError_1 = __importDefault(require("../../utils/classError"));
const seeker_model_1 = __importDefault(require("../../DB/models/seeker.model"));
const seekerJobs_model_1 = __importDefault(require("../../DB/models/seekerJobs.model"));
const seeker_repository_1 = require("../../DB/repositories/seeker.repository");
const seekerJobs_repository_1 = require("../../DB/repositories/seekerJobs.repository");
const s3_config_1 = require("../../utils/s3.config");
const events_1 = require("../../utils/events");
const multer_cloud_1 = require("../../middleware/multer.cloud");
const userVerification_model_1 = __importDefault(require("../../DB/models/userVerification.model"));
const userVerification_repository_1 = require("../../DB/repositories/userVerification.repository");
const offers_model_1 = __importDefault(require("../../DB/models/offers.model"));
const offers_repository_1 = require("../../DB/repositories/offers.repository");
const request_model_1 = require("../../DB/models/request.model");
class UserService {
    _userModel = new user_repository_1.userRepository(user_model_1.default);
    _otpModel = new otp_repository_1.otpRepository(otp_model_1.default);
    _seekerModel = new seeker_repository_1.seekerRepository(seeker_model_1.default);
    _seekerJobsModel = new seekerJobs_repository_1.seekerJobsRepository(seekerJobs_model_1.default);
    _verificationModel = new userVerification_repository_1.userVerificationRepository(userVerification_model_1.default);
    _offerModel = new offers_repository_1.offerRepository(offers_model_1.default);
    constructor() { }
    sendOtp = async (req, res, next) => {
        const { phone } = req.body;
        const existingOtp = await this._otpModel.findOne({ phone });
        if (existingOtp?.blockedUntil && existingOtp.blockedUntil > new Date()) {
            throw new classError_1.default(`Too many attempts. Try again after ${existingOtp.blockedUntil}`, 403);
        }
        if (existingOtp?.expireAt && existingOtp.expireAt > new Date()) {
            throw new classError_1.default("You can request a new OTP after 2 minutes", 400);
        }
        const otp = await (0, sendOtp_1.GenerateOTP)();
        console.log(otp);
        const hashedOTP = await (0, hash_1.Hash)(String(otp));
        await this._otpModel.findOneAndUpdate({ phone }, {
            otp: hashedOTP,
            expireAt: new Date(Date.now() + 2 * 60 * 1000),
            attempts: 0,
            blockedUntil: null,
        }, { upsert: true, new: true });
        await (0, sendwhatsApp_1.sendWhatsAppOTP)(phone, String(otp));
        return res.status(200).json({ message: "OTP sent successfully" });
    };
    verifyOtp = async (req, res, next) => {
        const { phone, otp } = req.body;
        const otpRecord = await this._otpModel.findOne({ phone });
        if (!otpRecord) {
            throw new classError_1.default("Invalid or expired OTP", 400);
        }
        const isMatch = await (0, hash_1.Compare)(String(otp), otpRecord.otp);
        if (!isMatch) {
            const newAttempts = otpRecord.attempts + 1;
            if (newAttempts >= 5) {
                await this._otpModel.findOneAndUpdate({ phone }, {
                    attempts: newAttempts,
                    blockedUntil: new Date(Date.now() + 24 * 60 * 60 * 1000),
                });
                throw new classError_1.default("Too many wrong attempts. You are blocked for 1 Day.", 403);
            }
            await this._otpModel.findOneAndUpdate({ phone }, { attempts: newAttempts });
            throw new classError_1.default(`Invalid OTP. Attempts left: ${5 - newAttempts}`, 400);
        }
        await this._otpModel.deleteOne({ phone });
        const existingUser = await this._userModel.findOne({ phone });
        const jwtid = (0, uuid_1.v4)();
        if (existingUser) {
            const access_token = await (0, token_1.generateToken)({
                payload: {
                    userId: existingUser._id,
                    phone: existingUser.phone,
                    userType: existingUser.userType,
                    accountStatus: existingUser.accountStatus,
                },
                signature: process.env.ACCESS_TOKEN_USER,
                options: { expiresIn: "1y", jwtid },
            });
            const refresh_token = await (0, token_1.generateToken)({
                payload: { userId: existingUser._id },
                signature: process.env.REFRESH_TOKEN_USER,
                options: { expiresIn: "1y", jwtid },
            });
            return res.status(200).json({
                message: "Login successfully",
                userType: existingUser.userType,
                access_token,
                refresh_token,
            });
        }
        else {
            const access_token = await (0, token_1.generateToken)({
                payload: {
                    phone,
                    profilePending: true,
                },
                signature: process.env.ACCESS_TOKEN_USER,
                options: { expiresIn: "1y", jwtid },
            });
            return res.status(200).json({
                message: "OTP verified successfully",
                access_token,
            });
        }
    };
    selectType = async (req, res, next) => {
        try {
            const { userType } = req.body;
            const phone = req.decoded?.phone;
            if (!phone) {
                return res.status(401).json({
                    success: false,
                    message: "Unauthorized",
                });
            }
            const existingUser = await this._userModel.findOne({ phone });
            if (existingUser) {
                return res.status(400).json({
                    success: false,
                    message: "User already exists",
                });
            }
            const newUserData = {
                phone,
                userType,
                accountStatus: user_model_1.AccountStatus.pending_profile,
            };
            const newUser = await this._userModel.create(newUserData);
            return res.status(201).json({
                success: true,
                message: "User type selected successfully",
                userId: newUser._id,
            });
        }
        catch (error) {
            next(error);
        }
    };
    getUserProfile = async (req, res, next) => {
        const userPhone = req.decoded?.phone;
        if (!userPhone)
            return res.status(401).json({ success: false, message: "Unauthorized" });
        const user = await this._userModel.findOne({ phone: userPhone });
        if (!user)
            return res
                .status(404)
                .json({ success: false, message: "User not found" });
        const seeker = await this._seekerModel.findOne({ userId: user._id });
        const jobs = await this._seekerJobsModel
            .find({ userId: user._id })
            .populate("jobId", "jobName");
        const completedOffers = await this._offerModel
            .find({
            seekerID: seeker?._id,
            offerStatus: "accepted",
        })
            .populate({
            path: "requestID",
            match: {
                requestStatus: request_model_1.RequestStatus.completed,
            },
        });
        const completedJobs = completedOffers.filter((offer) => offer.requestID).length;
        const profile = {
            firstName: user.firstName,
            lastName: user.lastName,
            age: user.age,
            gender: user.gender,
            city: user.city,
            location: user.location,
            type: seeker?.type || null,
            bio: seeker?.bio || null,
            jobs: jobs.map((j) => j.jobId?.jobName),
            completedJobs,
            createdAt: seeker?.createdAt || user.createdAt,
        };
        return res.status(200).json({ success: true, profile });
    };
    updateUser = async (req, res, next) => {
        const phone = req.decoded?.phone;
        const user = await this._userModel.findOne({ phone });
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        const { type, bio, ...userData } = req.body;
        const updatedUser = await this._userModel.findOneAndUpdate({ phone }, userData, { new: true });
        if (user.userType === "jobseeker" && (type || bio)) {
            await this._seekerModel.findOneAndUpdate({ userId: user._id }, { ...(type && { type }), ...(bio && { bio }) }, { new: true, upsert: true });
        }
        res.status(200).json({
            message: "User updated successfully",
            user: updatedUser,
            bio,
            type,
        });
    };
    upload = async (req, res, next) => {
        const { originalname, ContentType } = req.body;
        const { key, url } = await (0, s3_config_1.createUploadFilrPresignedUrl)({
            originalname,
            ContentType,
            path: `user/${req.decoded?.phone}/coverImages`,
        });
        const user = await this._userModel.findOne({
            phone: req.decoded?.phone,
        });
        await this._userModel.updateOne({ phone: user?.phone }, {
            profileImage: key,
            tempProfileImage: user?.profileImage,
        });
        events_1.eventEmitter.emit("uploadProfileImage", {
            userId: user?._id,
            oldKey: user?.profileImage,
            key,
            expiresIn: 60,
        });
        return res.status(200).json({ message: "success", url });
    };
    updateFCMToken = async (req, res) => {
        const phone = req.decoded?.phone;
        const { fcmToken } = req.body;
        if (!fcmToken) {
            return res.status(400).json({
                success: false,
                message: "FCM token is required",
            });
        }
        await this._userModel.findByIdAndUpdate({ phone }, {
            fcmToken,
        });
        return res.json({
            success: true,
            message: "FCM token updated",
        });
    };
    verifyAccount = async (req, res, next) => {
        try {
            const phone = req.decoded?.phone;
            const user = await this._userModel.findOne({ phone });
            if (!user) {
                return res.status(404).json({ message: "User not found" });
            }
            const existingVerification = await this._verificationModel.findOne({
                userID: user._id,
            });
            if (existingVerification) {
                return res.status(400).json({
                    success: false,
                    message: "تم رفع بيانات التوثيق بالفعل",
                });
            }
            const files = req.files;
            const idCard = files?.idCard?.[0];
            const commercial = files?.commercialRegister?.[0];
            if (!idCard) {
                return res.status(400).json({
                    message: "لازم ترفع صورة البطاقة",
                });
            }
            if (user.userType === "employer" && !commercial) {
                return res.status(400).json({
                    message: "لازم ترفع السجل التجاري",
                });
            }
            const idCardUrl = await (0, multer_cloud_1.uploadToCloudinary)(idCard);
            let commercialUrl = null;
            if (commercial) {
                commercialUrl = await (0, multer_cloud_1.uploadToCloudinary)(commercial);
            }
            const verification = await this._verificationModel.create({
                userID: user._id,
                nationalIDImage: idCardUrl,
                commercialRegisterImage: commercialUrl,
                status: user_model_1.VerificationStatus.pending,
            });
            await this._userModel.findByIdAndUpdate(user._id, {
                verificationStatus: user_model_1.VerificationStatus.underReview,
            });
            return res.json({
                success: true,
                message: "تم رفع المستندات وسيتم مراجعتها خلال 24 ساعة ⏳",
                data: verification,
            });
        }
        catch (error) {
            next(error);
        }
    };
    reviewVerification = async (req, res) => {
        try {
            const { id } = req.params;
            const { status } = req.body;
            const allowedStatus = ["verified", "rejected"];
            if (!allowedStatus.includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid status",
                });
            }
            const verification = await this._verificationModel.findOne({ _id: id });
            if (!verification) {
                return res.status(404).json({
                    success: false,
                    message: "Verification not found",
                });
            }
            if (verification.status === user_model_1.VerificationStatus.verified) {
                return res.status(400).json({
                    success: false,
                    message: "Already verified",
                });
            }
            verification.status = status;
            await verification.save();
            let verificationStatus;
            if (status === "verified") {
                verificationStatus = user_model_1.VerificationStatus.verified;
            }
            else {
                verificationStatus = user_model_1.VerificationStatus.rejected;
            }
            await this._userModel.findByIdAndUpdate(verification.userID, {
                verificationStatus,
            });
            return res.json({
                success: true,
                message: `Verification ${status} successfully`,
            });
        }
        catch (error) {
            return res.status(500).json({
                success: false,
                message: "Server error",
            });
        }
    };
}
exports.default = new UserService();
