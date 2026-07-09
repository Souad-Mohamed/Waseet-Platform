"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const subscriptionPlanSchema = new mongoose_1.default.Schema({
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true },
    credits: { type: Number, required: true },
    durationDays: { type: Number, required: true },
    isActive: { type: Boolean, default: true },
}, { timestamps: true });
const subscriptionPlanModel = mongoose_1.default.models.SubscriptionPlan ||
    mongoose_1.default.model("SubscriptionPlan", subscriptionPlanSchema);
exports.default = subscriptionPlanModel;
