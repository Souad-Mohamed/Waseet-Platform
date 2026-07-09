"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransactionStatus = exports.TransactionType = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
var TransactionType;
(function (TransactionType) {
    TransactionType["subscription_charge"] = "subscription_charge";
    TransactionType["phone_view_deduct"] = "phone_view_deduct";
    TransactionType["offer_deduct"] = "offer_deduct";
    TransactionType["top_up"] = "top_up";
    TransactionType["refund"] = "refund";
})(TransactionType || (exports.TransactionType = TransactionType = {}));
var TransactionStatus;
(function (TransactionStatus) {
    TransactionStatus["success"] = "success";
    TransactionStatus["failed"] = "failed";
    TransactionStatus["pending"] = "pending";
})(TransactionStatus || (exports.TransactionStatus = TransactionStatus = {}));
const walletTransactionSchema = new mongoose_1.default.Schema({
    walletId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Wallet",
        required: true,
    },
    employerId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Employer",
        required: false,
    },
    seekerId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Seeker",
        required: false,
    },
    type: { type: String, enum: TransactionType, required: true },
    amount: { type: Number, required: true },
    balanceBefore: { type: Number, required: true },
    balanceAfter: { type: Number, required: true },
    status: {
        type: String,
        enum: TransactionStatus,
        default: TransactionStatus.success,
    },
    meta: {
        planId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "SubscriptionPlan" },
        seekerId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "User" },
        offerId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "Offer" },
        requestId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "Request" },
        paymentRef: { type: String },
    },
}, { timestamps: true });
walletTransactionSchema.index({ employerId: 1, createdAt: -1 });
walletTransactionSchema.index({ seekerId: 1, createdAt: -1 });
const walletTransactionModel = mongoose_1.default.models.WalletTransaction ||
    mongoose_1.default.model("WalletTransaction", walletTransactionSchema);
exports.default = walletTransactionModel;
