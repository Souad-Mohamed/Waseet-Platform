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
const express_1 = require("express");
const offer_service_1 = __importDefault(require("./offer.service"));
const UV = __importStar(require("./offer.validation"));
const Validation_1 = require("../../middleware/Validation");
const Authentication_1 = require("../../middleware/Authentication");
const userRouter = (0, express_1.Router)();
userRouter.post("/sendOtp", offer_service_1.default.sendOtp);
userRouter.post("/verifyOtp", (0, Validation_1.Validation)(UV.verifyOtpSchema), offer_service_1.default.verifyOtp);
userRouter.post("/selectType", (0, Authentication_1.Authentication)(), offer_service_1.default.selectType);
userRouter.get("/profile", (0, Authentication_1.Authentication)(), offer_service_1.default.getUserProfile);
userRouter.patch("/update", (0, Authentication_1.Authentication)(), offer_service_1.default.updateUser);
userRouter.post("/upload", (0, Authentication_1.Authentication)(), offer_service_1.default.upload);
exports.default = userRouter;
