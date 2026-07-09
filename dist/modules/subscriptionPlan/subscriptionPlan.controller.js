"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const subscriptionPlan_service_1 = __importDefault(require("./subscriptionPlan.service"));
const Authentication_1 = require("../../middleware/Authentication");
const subscriptionPlanRouter = (0, express_1.Router)();
subscriptionPlanRouter.get("/", (0, Authentication_1.Authentication)(), subscriptionPlan_service_1.default.getAllPlans);
subscriptionPlanRouter.post("/create", (0, Authentication_1.Authentication)(), subscriptionPlan_service_1.default.createPlan);
subscriptionPlanRouter.put("/:id", (0, Authentication_1.Authentication)(), subscriptionPlan_service_1.default.updatePlan);
subscriptionPlanRouter.patch("/:id", (0, Authentication_1.Authentication)(), subscriptionPlan_service_1.default.togglePlan);
subscriptionPlanRouter.get("/active", (0, Authentication_1.Authentication)(), subscriptionPlan_service_1.default.getActivePlans);
exports.default = subscriptionPlanRouter;
