import mongoose from "mongoose";

export interface IChatbotSession {
  phone: string;
  answers: Record<string, any>;
  step: number;
  lastJob?: string;
}

const chatbotSchema = new mongoose.Schema<IChatbotSession>(
  {
    phone: {
      type: String,
      required: true,
    },
    answers: {
      type: Object,
      default: {},
    },

    step: {
      type: Number,
      default: 0,
    },
    lastJob: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  },
);

chatbotSchema.index({ phone: 1 });

export const chatbotModel =
  mongoose.models.Chatbot ||
  mongoose.model<IChatbotSession>("Chatbot", chatbotSchema);
