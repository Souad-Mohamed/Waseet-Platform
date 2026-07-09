"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.JobType = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
var JobType;
(function (JobType) {
    JobType["technical"] = "technical";
    JobType["normal"] = "normal";
})(JobType || (exports.JobType = JobType = {}));
const jobsSchema = new mongoose_1.default.Schema({
    jobName: { type: String, required: true, trim: true, unique: true },
    type: { type: String, enum: Object.values(JobType), required: true },
});
const jobsModel = mongoose_1.default.models.Jobs || mongoose_1.default.model("Jobs", jobsSchema);
exports.default = jobsModel;
