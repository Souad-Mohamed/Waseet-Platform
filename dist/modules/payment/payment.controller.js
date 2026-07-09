"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const payment_service_1 = __importDefault(require("./payment.service"));
const Authentication_1 = require("../../middleware/Authentication");
const paymentRouter = (0, express_1.Router)();
paymentRouter.post("/initiate", (0, Authentication_1.Authentication)(), payment_service_1.default.initiatePayment);
paymentRouter.post("/initiate-seeker", (0, Authentication_1.Authentication)(), payment_service_1.default.seekerTopUp);
paymentRouter.post("/webhook", payment_service_1.default.paymobWebhook);
exports.default = paymentRouter;
