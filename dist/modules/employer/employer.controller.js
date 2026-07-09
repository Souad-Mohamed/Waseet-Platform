"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const employer_service_1 = __importDefault(require("./employer.service"));
const Authentication_1 = require("../../middleware/Authentication");
const employerRouter = (0, express_1.Router)();
employerRouter.get("/profile", (0, Authentication_1.Authentication)(), employer_service_1.default.getEmployerProfile);
employerRouter.post("/updateProfile", (0, Authentication_1.Authentication)(), employer_service_1.default.updateEmployerProfile);
employerRouter.post("/seekerProfile/:id", (0, Authentication_1.Authentication)(), employer_service_1.default.getSeekerProfile);
exports.default = employerRouter;
