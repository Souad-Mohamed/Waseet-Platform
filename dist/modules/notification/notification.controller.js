"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const notification_service_1 = __importDefault(require("./notification.service"));
const Authentication_1 = require("../../middleware/Authentication");
const notificationRouter = (0, express_1.Router)();
notificationRouter.patch("/send", (0, Authentication_1.Authentication)(), notification_service_1.default.sendNotification);
notificationRouter.get("/", (0, Authentication_1.Authentication)(), notification_service_1.default.getNotifications);
notificationRouter.patch("/mark-all-as-read", (0, Authentication_1.Authentication)(), notification_service_1.default.markAllAsRead);
exports.default = notificationRouter;
