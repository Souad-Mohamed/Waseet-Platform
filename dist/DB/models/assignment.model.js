"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const assignmentSchema = new mongoose_1.default.Schema({
    offerID: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Offer",
        required: true,
    },
    seekerID: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Seeker",
        required: true,
    },
    price: { type: Number, required: true },
    acceptedAt: { type: Date, default: Date.now },
}, { timestamps: true });
const assignmentModel = mongoose_1.default.models.Assignment ||
    mongoose_1.default.model("Assignment", assignmentSchema);
exports.default = assignmentModel;
