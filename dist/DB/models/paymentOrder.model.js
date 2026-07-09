"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentOwnerType = exports.PaymentMethod = exports.PaymentStatus = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
var PaymentStatus;
(function (PaymentStatus) {
    PaymentStatus["pending"] = "pending";
    PaymentStatus["success"] = "success";
    PaymentStatus["failed"] = "failed";
})(PaymentStatus || (exports.PaymentStatus = PaymentStatus = {}));
var PaymentMethod;
(function (PaymentMethod) {
    PaymentMethod["card"] = "card";
    PaymentMethod["vodafone_cash"] = "vodafone_cash";
    PaymentMethod["orange_money"] = "orange_money";
})(PaymentMethod || (exports.PaymentMethod = PaymentMethod = {}));
var PaymentOwnerType;
(function (PaymentOwnerType) {
    PaymentOwnerType["employer"] = "employer";
    PaymentOwnerType["seeker"] = "seeker";
})(PaymentOwnerType || (exports.PaymentOwnerType = PaymentOwnerType = {}));
const paymentOrderSchema = new mongoose_1.default.Schema({
    ownerType: {
        type: String,
        enum: PaymentOwnerType,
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
    planId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "SubscriptionPlan",
        required: false,
    },
    amount: { type: Number, required: true },
    currency: { type: String, default: "EGP" },
    status: { type: String, enum: PaymentStatus, default: PaymentStatus.pending },
    method: { type: String, enum: PaymentMethod },
    paymobOrderId: { type: String, index: true },
    paymobTxnId: { type: String },
    walletCharged: { type: Boolean, default: false },
}, { timestamps: true });
const paymentOrderModel = mongoose_1.default.models.PaymentOrder ||
    mongoose_1.default.model("PaymentOrder", paymentOrderSchema);
exports.default = paymentOrderModel;
