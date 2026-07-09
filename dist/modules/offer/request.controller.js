"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const request_service_1 = __importDefault(require("./request.service"));
const Authentication_1 = require("../../middleware/Authentication");
const requestRouter = (0, express_1.Router)();
requestRouter.get("/current", (0, Authentication_1.Authentication)(), request_service_1.default.getCurrentJobs);
requestRouter.get("/submitted", (0, Authentication_1.Authentication)(), request_service_1.default.getSubmittedOffers);
requestRouter.get("/accepted", (0, Authentication_1.Authentication)(), request_service_1.default.getAcceptedOffers);
exports.default = requestRouter;
