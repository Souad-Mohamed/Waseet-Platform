"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const Jobs_repository_1 = require("../../DB/repositories/Jobs.repository");
const jobs_model_1 = __importDefault(require("../../DB/models/jobs.model"));
const classError_1 = __importDefault(require("../../utils/classError"));
class JobsService {
    _jobsModel = new Jobs_repository_1.JobsRepository(jobs_model_1.default);
    constructor() { }
    createJob = async (req, res, next) => {
        try {
            const { jobName } = req.body;
            if (!jobName) {
                return next(new classError_1.default("اسم الوظيفة مطلوب", 400));
            }
            let job = await this._jobsModel.findOne({ jobName });
            if (job) {
                return next(new classError_1.default("الوظيفة موجودة بالفعل", 409));
            }
            job = await this._jobsModel.create({ jobName });
            return res.status(201).json({
                success: true,
                message: "تم إنشاء الوظيفة بنجاح",
                job,
            });
        }
        catch (error) {
            next(error);
        }
    };
}
exports.default = new JobsService();
