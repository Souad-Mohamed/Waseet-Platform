import mongoose, { Types } from "mongoose";
import { Schema } from "mongoose";

export interface ISeekerJobs {
  userId: Types.ObjectId;
  jobId: Types.ObjectId;
}

const seekerJobsSchema = new mongoose.Schema<ISeekerJobs>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: "User",
  },
  jobId: {
    type: Schema.Types.ObjectId,
    ref: "Jobs",
  },
});

const seekerJobsModel =
  mongoose.models.SeekerJobs ||
  mongoose.model<ISeekerJobs>("SeekerJobs", seekerJobsSchema);

export default seekerJobsModel