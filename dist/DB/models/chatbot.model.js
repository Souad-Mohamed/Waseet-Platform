"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.chatbotModel = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const chatbotSchema = new mongoose_1.default.Schema({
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
}, {
    timestamps: true,
});
chatbotSchema.index({ phone: 1 });
exports.chatbotModel = mongoose_1.default.models.Chatbot ||
    mongoose_1.default.model("Chatbot", chatbotSchema);
