"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const mongoose_2 = require("mongoose");
const seekerJobsSchema = new mongoose_1.default.Schema({
    userId: {
        type: mongoose_2.Schema.Types.ObjectId,
        ref: "User",
    },
    jobId: {
        type: mongoose_2.Schema.Types.ObjectId,
        ref: "Jobs",
    },
});
const seekerJobsModel = mongoose_1.default.models.SeekerJobs ||
    mongoose_1.default.model("SeekerJobs", seekerJobsSchema);
exports.default = seekerJobsModel;
