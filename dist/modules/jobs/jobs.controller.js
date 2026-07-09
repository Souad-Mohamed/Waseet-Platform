"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const jobs_service_1 = __importDefault(require("./jobs.service"));
const jobsRouter = (0, express_1.Router)();
jobsRouter.post("/jobs", jobs_service_1.default.createJob);
exports.default = jobsRouter;
