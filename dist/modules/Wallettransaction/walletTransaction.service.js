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
const walletTransaction_model_1 = __importDefault(require("../../DB/models/walletTransaction.model"));
const wallet_model_1 = __importStar(require("../../DB/models/wallet.model"));
const employer_model_1 = __importDefault(require("../../DB/models/employer.model"));
const user_model_1 = __importDefault(require("../../DB/models/user.model"));
const employer_repository_1 = require("../../DB/repositories/employer.repository");
const user_repository_1 = require("../../DB/repositories/user.repository");
const walletTransaction_model_2 = require("../../DB/models/walletTransaction.model");
const walletTranscation_repository_1 = require("../../DB/repositories/walletTranscation.repository");
const wallet_repository_1 = require("../../DB/repositories/wallet.repository");
class WalletTransactionService {
    _transactionModel = new walletTranscation_repository_1.WalletTransactionRepository(walletTransaction_model_1.default);
    _walletModel = new wallet_repository_1.WalletRepository(wallet_model_1.default);
    _employerModel = new employer_repository_1.employerRepository(employer_model_1.default);
    _userModel = new user_repository_1.userRepository(user_model_1.default);
    getMyTransactions = async (req, res, next) => {
        try {
            const phone = req.decoded?.phone;
            const page = Math.max(1, parseInt(req.query.page) || 1);
            const limit = Math.min(50, parseInt(req.query.limit) || 10);
            const skip = (page - 1) * limit;
            const type = req.query.type;
            const employerTypes = [
                walletTransaction_model_2.TransactionType.subscription_charge,
                walletTransaction_model_2.TransactionType.phone_view_deduct,
                walletTransaction_model_2.TransactionType.refund,
            ];
            if (type && !employerTypes.includes(type)) {
                return res.status(400).json({
                    success: false,
                    message: `Invalid type. Must be one of: ${employerTypes.join(", ")}`,
                });
            }
            const user = await this._userModel.findOne({ phone });
            if (!user)
                return res.status(404).json({ success: false, message: "User not found" });
            const employer = await this._employerModel.findOne({ userID: user._id });
            if (!employer)
                return res.status(404).json({ success: false, message: "Employer not found" });
            const filter = { employerId: employer._id };
            if (type)
                filter.type = type;
            const [transactions, total] = await Promise.all([
                this._transactionModel
                    .find(filter)
                    .sort({ createdAt: -1 })
                    .skip(skip)
                    .limit(limit)
                    .populate([
                    { path: "meta.planId", select: "name price credits" },
                    { path: "meta.seekerId", select: "firstName lastName phone" },
                ]),
                this._transactionModel.countDocuments(filter),
            ]);
            return res.status(200).json({
                success: true,
                pagination: { page, limit, total, pages: Math.ceil(total / limit) },
                transactions,
            });
        }
        catch (error) {
            next(error);
        }
    };
    getTransactionById = async (req, res, next) => {
        try {
            const phone = req.decoded?.phone;
            const { id } = req.params;
            const user = await this._userModel.findOne({ phone });
            if (!user)
                return res.status(404).json({ success: false, message: "User not found" });
            const employer = await this._employerModel.findOne({ userID: user._id });
            if (!employer)
                return res.status(404).json({ success: false, message: "Employer not found" });
            const transaction = await this._transactionModel.findOne({
                _id: id,
                employerId: employer._id,
            });
            if (!transaction)
                return res.status(404).json({ success: false, message: "Transaction not found" });
            return res.status(200).json({ success: true, transaction });
        }
        catch (error) {
            next(error);
        }
    };
    getTransactionsSummary = async (req, res, next) => {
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
            const breakdown = await walletTransaction_model_1.default.aggregate([
                { $match: { employerId: employer._id } },
                {
                    $group: {
                        _id: "$type",
                        count: { $sum: 1 },
                        total: { $sum: "$amount" },
                    },
                },
            ]);
            const recent = await this._transactionModel
                .find({ employerId: employer._id })
                .sort({ createdAt: -1 })
                .limit(5);
            return res.status(200).json({
                success: true,
                summary: {
                    currentCredits: wallet?.credits ?? 0,
                    totalCharged: wallet?.totalCharged ?? 0,
                    totalUsed: wallet?.totalUsed ?? 0,
                    breakdown,
                },
                recent,
            });
        }
        catch (error) {
            next(error);
        }
    };
}
exports.default = new WalletTransactionService();
