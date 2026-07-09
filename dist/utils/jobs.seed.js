"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedJobs = void 0;
const jobs_model_1 = require("../DB/models/jobs.model");
const defaultJobs = [
    { jobName: "سباك", type: jobs_model_1.JobType.technical },
    { jobName: "كهربائي", type: jobs_model_1.JobType.technical },
    { jobName: "نجار", type: jobs_model_1.JobType.technical },
    { jobName: "فني تكييف", type: jobs_model_1.JobType.technical },
    { jobName: "نقاش", type: jobs_model_1.JobType.technical },
    { jobName: "حداد", type: jobs_model_1.JobType.technical },
    { jobName: "ميكانيكي", type: jobs_model_1.JobType.technical },
    { jobName: "فني ثلاجات", type: jobs_model_1.JobType.technical },
    { jobName: "بلاط", type: jobs_model_1.JobType.technical },
    { jobName: "فني شبكات", type: jobs_model_1.JobType.technical },
    { jobName: "كاشير", type: jobs_model_1.JobType.normal },
    { jobName: "محاسب", type: jobs_model_1.JobType.normal },
    { jobName: "موظف إداري", type: jobs_model_1.JobType.normal },
    { jobName: "مندوب مبيعات", type: jobs_model_1.JobType.normal },
    { jobName: "سكرتير", type: jobs_model_1.JobType.normal },
    { jobName: "مشرف", type: jobs_model_1.JobType.normal },
    { jobName: "مسوق", type: jobs_model_1.JobType.normal },
    { jobName: "مدخل بيانات", type: jobs_model_1.JobType.normal },
    { jobName: "خدمة عملاء", type: jobs_model_1.JobType.normal },
    { jobName: "موظف مخازن", type: jobs_model_1.JobType.normal },
];
const seedJobs = async (jobsRepo) => {
    try {
        for (const job of defaultJobs) {
            const exists = await jobsRepo.findOne({ jobName: job.jobName });
            if (!exists) {
                await jobsRepo.create(job);
            }
        }
        console.log("✅ Jobs seeded successfully");
    }
    catch (err) {
        console.error("❌ Failed to seed jobs:", err);
    }
};
exports.seedJobs = seedJobs;
