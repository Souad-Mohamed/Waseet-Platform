"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const request_service_1 = __importDefault(require("./request.service"));
const Authentication_1 = require("../../middleware/Authentication");
const requestRouter = (0, express_1.Router)();
requestRouter.get("/", (0, Authentication_1.Authentication)(), request_service_1.default.getAllRequests);
requestRouter.get("/details/:requestId", (0, Authentication_1.Authentication)(), request_service_1.default.getRequestDetails);
requestRouter.get("/client-profile/:id", (0, Authentication_1.Authentication)(), request_service_1.default.getClientProfileFromRequest);
requestRouter.post("/create", (0, Authentication_1.Authentication)(), request_service_1.default.createRequest);
requestRouter.delete("/delete/:requestId", (0, Authentication_1.Authentication)(), request_service_1.default.deleteRequest);
requestRouter.patch("/complete/:requestId", (0, Authentication_1.Authentication)(), request_service_1.default.completeRequest);
requestRouter.get("/lastClientRequest", (0, Authentication_1.Authentication)(), request_service_1.default.getLastClientRequest);
exports.default = requestRouter;
