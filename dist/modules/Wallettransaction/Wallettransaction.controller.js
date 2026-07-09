"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const walletTransaction_service_1 = __importDefault(require("./walletTransaction.service"));
const Authentication_1 = require("../../middleware/Authentication");
const walletTransactionRouter = (0, express_1.Router)();
walletTransactionRouter.get("/", (0, Authentication_1.Authentication)(), walletTransaction_service_1.default.getMyTransactions);
walletTransactionRouter.get("/summary", (0, Authentication_1.Authentication)(), walletTransaction_service_1.default.getTransactionsSummary);
walletTransactionRouter.get("/:id", (0, Authentication_1.Authentication)(), walletTransaction_service_1.default.getTransactionById);
exports.default = walletTransactionRouter;
