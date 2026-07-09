"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const wallet_service_1 = __importDefault(require("./wallet.service"));
const Authentication_1 = require("../../middleware/Authentication");
const walletRouter = (0, express_1.Router)();
walletRouter.get("/", (0, Authentication_1.Authentication)(), wallet_service_1.default.getMyWallet);
walletRouter.get("/seeker", (0, Authentication_1.Authentication)(), wallet_service_1.default.getMyWalletSeeker);
exports.default = walletRouter;
