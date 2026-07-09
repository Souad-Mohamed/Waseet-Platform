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
const employer_model_1 = __importStar(require("../../DB/models/employer.model"));
const user_model_1 = __importDefault(require("../../DB/models/user.model"));
const employer_repository_1 = require("../../DB/repositories/employer.repository");
const user_repository_1 = require("../../DB/repositories/user.repository");
const seeker_repository_1 = require("../../DB/repositories/seeker.repository");
const seeker_model_1 = __importDefault(require("../../DB/models/seeker.model"));
const mongoose_1 = __importDefault(require("mongoose"));
const wallet_repository_1 = require("../../DB/repositories/wallet.repository");
const wallet_model_1 = __importDefault(require("../../DB/models/wallet.model"));
const walletTransaction_model_1 = __importStar(require("../../DB/models/walletTransaction.model"));
const walletTranscation_repository_1 = require("../../DB/repositories/walletTranscation.repository");
class EmployerService {
    _userModel = new user_repository_1.userRepository(user_model_1.default);
    _employerModel = new employer_repository_1.employerRepository(employer_model_1.default);
    _seekerModel = new seeker_repository_1.seekerRepository(seeker_model_1.default);
    _walletModel = new wallet_repository_1.WalletRepository(wallet_model_1.default);
    _walletTransactionModel = new walletTranscation_repository_1.WalletTransactionRepository(walletTransaction_model_1.default);
    constructor() {
    }
    getEmployerProfile = async (req, res, next) => {
        try {
            const userPhone = req.decoded?.phone;
            if (!userPhone)
                return res.status(401).json({ success: false, message: "Unauthorized" });
            const user = await this._userModel.findOne({ phone: userPhone });
            if (!user)
                return res.status(404).json({ success: false, message: "User not found" });
            const employer = await this._employerModel.findOne({ userID: user._id });
            if (!employer)
                return res.status(404).json({ success: false, message: "Employer not found" });
            const wallet = await this._walletModel.findOne({ employerId: employer._id });
            return res.status(200).json({
                success: true,
                profile: {
                    firstName: user.firstName,
                    lastName: user.lastName,
                    age: user.age,
                    gender: user.gender,
                    city: user.city,
                    location: user.location,
                    companyName: employer.companyName || null,
                    bio: employer.bio || null,
                    is_verified: employer.is_verified,
                    createdAt: employer.createdAt || user.createdAt,
                    profilePicture: user.profileImage || null,
                },
                wallet: {
                    credits: wallet?.credits ?? 0,
                    totalUsed: wallet?.totalUsed ?? 0,
                },
            });
        }
        catch (error) {
            next(error);
        }
    };
    updateEmployerProfile = async (req, res, next) => {
        try {
            const userPhone = req.decoded?.phone;
            if (!userPhone)
                return res.status(401).json({ success: false, message: "Unauthorized" });
            const user = await this._userModel.findOne({ phone: userPhone });
            if (!user)
                return res.status(404).json({ success: false, message: "User not found" });
            const { companyName, bio, ...userData } = req.body;
            const updatedUser = await this._userModel.findOneAndUpdate({ phone: userPhone }, userData, { new: true });
            const updatedEmployer = await this._employerModel.findOneAndUpdate({ userID: user._id }, {
                ...(companyName && { companyName }),
                ...(bio && { bio }),
            }, { new: true, upsert: true });
            return res.status(200).json({
                success: true,
                message: "Employer profile updated successfully",
                profile: {
                    firstName: updatedUser?.firstName,
                    lastName: updatedUser?.lastName,
                    age: updatedUser?.age,
                    gender: updatedUser?.gender,
                    city: updatedUser?.city,
                    location: updatedUser?.location,
                    companyName: updatedEmployer?.companyName || null,
                    bio: updatedEmployer?.bio || null,
                    is_verified: updatedEmployer?.is_verified,
                },
            });
        }
        catch (error) {
            next(error);
        }
    };
    getSeekerProfile = async (req, res, next) => {
        const seekerId = req.params.id;
        const phone = req.decoded?.phone;
        const seeker = await this._seekerModel.findOne({ _id: seekerId });
        if (!seeker)
            return res.status(404).json({ success: false, message: "Seeker not found" });
        const seekerUser = await this._userModel.findOne({ _id: seeker.userId });
        if (!seekerUser)
            return res.status(404).json({ success: false, message: "Seeker user not found" });
        const existUser = await this._userModel.findOne({ phone });
        if (!existUser)
            return res.status(404).json({ success: false, message: "User not found" });
        const employer = await this._employerModel.findOne({ userID: existUser._id });
        if (!employer)
            return res.status(404).json({ success: false, message: "Employer not found" });
        const alreadyViewed = employer.phoneViews.some((v) => v.seekerId.toString() === seekerId);
        if (alreadyViewed) {
            return res.status(200).json({
                success: true,
                viewType: "already_viewed",
                data: {
                    _id: seeker._id,
                    firstName: seekerUser.firstName,
                    lastName: seekerUser.lastName,
                    age: seekerUser.age,
                    location: seekerUser.location,
                    bio: seeker.bio,
                    phone: seekerUser.phone,
                },
            });
        }
        const now = new Date();
        const thisMonthStart = (0, employer_model_1.startOfMonth)(now);
        const lastResetAt = new Date(employer.freeViews.resetAt);
        const shouldReset = lastResetAt < thisMonthStart;
        const currentFreeCount = shouldReset ? 0 : employer.freeViews.count;
        const FREE_LIMIT = 3;
        if (currentFreeCount < FREE_LIMIT) {
            await this._employerModel.findByIdAndUpdate(employer._id, {
                $set: {
                    "freeViews.count": currentFreeCount + 1,
                    "freeViews.resetAt": shouldReset ? thisMonthStart : employer.freeViews.resetAt,
                },
                $push: {
                    phoneViews: {
                        seekerId: new mongoose_1.default.Types.ObjectId(seekerId),
                        firstViewedAt: now,
                    },
                },
            });
            return res.status(200).json({
                success: true,
                viewType: "free",
                freeViewsUsed: currentFreeCount + 1,
                freeViewsRemaining: FREE_LIMIT - (currentFreeCount + 1),
                data: {
                    _id: seeker._id,
                    firstName: seekerUser.firstName,
                    lastName: seekerUser.lastName,
                    age: seekerUser.age,
                    location: seekerUser.location,
                    bio: seeker.bio,
                    phone: seekerUser.phone,
                },
            });
        }
        const wallet = await this._walletModel.findOne({ employerId: employer._id });
        if (!wallet || wallet.credits < 1) {
            return res.status(402).json({
                success: false,
                message: "Free views exhausted. Please subscribe to a plan.",
                credits: wallet?.credits ?? 0,
                freeViewsUsed: FREE_LIMIT,
                freeViewsRemaining: 0,
                freeViewsResetsAt: new Date(thisMonthStart.getFullYear(), thisMonthStart.getMonth() + 1, 1),
            });
        }
        const session = await mongoose_1.default.startSession();
        session.startTransaction();
        try {
            const updatedWallet = await this._walletModel.findByIdAndUpdate(wallet._id, { $inc: { credits: -1, totalUsed: 1 } }, { new: true, session });
            if (!updatedWallet)
                throw new Error("Wallet update failed");
            await this._walletTransactionModel.createOne({
                walletId: wallet._id,
                employerId: employer._id,
                type: walletTransaction_model_1.TransactionType.phone_view_deduct,
                amount: -1,
                balanceBefore: wallet.credits,
                balanceAfter: updatedWallet.credits,
                status: walletTransaction_model_1.TransactionStatus.success,
                meta: { seekerId: seekerUser._id },
            }, session);
            await this._employerModel.findByIdAndUpdate(employer._id, {
                $push: {
                    phoneViews: {
                        seekerId: new mongoose_1.default.Types.ObjectId(seekerId),
                        firstViewedAt: now,
                    },
                },
            }, { session });
            await session.commitTransaction();
            return res.status(200).json({
                success: true,
                viewType: "paid",
                remainingCredits: updatedWallet.credits,
                data: {
                    _id: seeker._id,
                    firstName: seekerUser.firstName,
                    lastName: seekerUser.lastName,
                    age: seekerUser.age,
                    location: seekerUser.location,
                    bio: seeker.bio,
                    phone: seekerUser.phone,
                },
            });
        }
        catch (error) {
            await session.abortTransaction();
            next(error);
        }
        finally {
            session.endSession();
        }
    };
}
exports.default = new EmployerService();
