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
const wallet_model_1 = __importStar(require("../../DB/models/wallet.model"));
const walletTransaction_model_1 = __importDefault(require("../../DB/models/walletTransaction.model"));
const employer_model_1 = __importDefault(require("../../DB/models/employer.model"));
const seeker_model_1 = __importDefault(require("../../DB/models/seeker.model"));
const user_model_1 = __importDefault(require("../../DB/models/user.model"));
const wallet_repository_1 = require("../../DB/repositories/wallet.repository");
const walletTranscation_repository_1 = require("../../DB/repositories/walletTranscation.repository");
const employer_repository_1 = require("../../DB/repositories/employer.repository");
const seeker_repository_1 = require("../../DB/repositories/seeker.repository");
const user_repository_1 = require("../../DB/repositories/user.repository");
class WalletService {
    _walletModel = new wallet_repository_1.WalletRepository(wallet_model_1.default);
    _transactionModel = new walletTranscation_repository_1.WalletTransactionRepository(walletTransaction_model_1.default);
    _employerModel = new employer_repository_1.employerRepository(employer_model_1.default);
    _seekerModel = new seeker_repository_1.seekerRepository(seeker_model_1.default);
    _userModel = new user_repository_1.userRepository(user_model_1.default);
    getMyWallet = async (req, res, next) => {
        try {
            const phone = req.decoded?.phone;
            const user = await this._userModel.findOne({ phone });
            if (!user)
                return res.status(404).json({ success: false, message: "User not found" });
            const employer = await this._employerModel.findOne({ userID: user._id });
            if (!employer)
                return res.status(404).json({ success: false, message: "Employer not found" });
            const wallet = await this._walletModel.findOne({
                employerId: employer._id,
                ownerType: wallet_model_1.WalletOwnerType.employer,
            });
            return res.status(200).json({
                success: true,
                wallet: wallet
                    ? {
                        credits: wallet.credits,
                        totalCharged: wallet.totalCharged,
                        totalUsed: wallet.totalUsed,
                    }
                    : { credits: 0, totalCharged: 0, totalUsed: 0 },
            });
        }
        catch (error) {
            next(error);
        }
    };
    getMyWalletSeeker = async (req, res, next) => {
        try {
            const phone = req.decoded?.phone;
            const user = await this._userModel.findOne({ phone });
            if (!user)
                return res.status(404).json({ success: false, message: "User not found" });
            const seeker = await this._seekerModel.findOne({ userId: user._id });
            if (!seeker)
                return res.status(404).json({ success: false, message: "Seeker not found" });
            const wallet = await this._walletModel.findOne({
                seekerId: seeker._id,
                ownerType: wallet_model_1.WalletOwnerType.seeker,
            });
            return res.status(200).json({
                success: true,
                wallet: wallet
                    ? {
                        credits: wallet.credits,
                        totalCharged: wallet.totalCharged,
                        totalUsed: wallet.totalUsed,
                    }
                    : { credits: 0, totalCharged: 0, totalUsed: 0 },
            });
        }
        catch (error) {
            next(error);
        }
    };
}
exports.default = new WalletService();
