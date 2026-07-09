"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WalletOwnerType = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
var WalletOwnerType;
(function (WalletOwnerType) {
    WalletOwnerType["employer"] = "employer";
    WalletOwnerType["seeker"] = "seeker";
})(WalletOwnerType || (exports.WalletOwnerType = WalletOwnerType = {}));
const walletSchema = new mongoose_1.default.Schema({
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
    ownerType: { type: String, enum: WalletOwnerType, required: true },
    credits: { type: Number, default: 0 },
    totalCharged: { type: Number, default: 0 },
    totalUsed: { type: Number, default: 0 },
}, { timestamps: true });
walletSchema.index({ employerId: 1 }, { unique: true, sparse: true });
walletSchema.index({ seekerId: 1 }, { unique: true, sparse: true });
const walletModel = mongoose_1.default.models.Wallet || mongoose_1.default.model("Wallet", walletSchema);
exports.default = walletModel;
