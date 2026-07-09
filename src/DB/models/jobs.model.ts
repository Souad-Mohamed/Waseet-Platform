import mongoose from "mongoose";

// ===== ENUMS =====
export enum JobType {
  technical = "technical",
  normal = "normal",
}

// ===== INTERFACE =====
export interface IJobs {
  jobName: string;
  type: JobType;
}

// ===== SCHEMA =====
const jobsSchema = new mongoose.Schema<IJobs>({
  jobName: { type: String, required: true, trim: true, unique: true },
  type: { type: String, enum: Object.values(JobType), required: true },
});

const jobsModel =
  mongoose.models.Jobs || mongoose.model<IJobs>("Jobs", jobsSchema);

export default jobsModel;