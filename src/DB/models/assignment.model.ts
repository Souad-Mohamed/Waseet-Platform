import mongoose, { Types } from "mongoose";

export interface IAssignment {
  offerID: Types.ObjectId;
  seekerID: Types.ObjectId;
  price: number;
  acceptedAt: Date;
}

const assignmentSchema = new mongoose.Schema<IAssignment>(
  {
    offerID: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Offer",
      required: true,
    },
    seekerID: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Seeker",
      required: true,
    },
    price: { type: Number, required: true },
    acceptedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

const assignmentModel =
  mongoose.models.Assignment ||
  mongoose.model<IAssignment>("Assignment", assignmentSchema);

export default assignmentModel;
