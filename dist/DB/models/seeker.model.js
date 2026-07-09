"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SeekerType = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const mongoose_2 = require("mongoose");
var SeekerType;
(function (SeekerType) {
    SeekerType["normal"] = "normal";
    SeekerType["technical"] = "technical";
})(SeekerType || (exports.SeekerType = SeekerType = {}));
const seekerSchema = new mongoose_1.default.Schema({
    userId: {
        type: mongoose_2.Schema.Types.ObjectId,
        ref: "User",
    },
    isWorker: { type: Boolean, required: true },
    experience: { type: Number },
    bio: { type: String },
    type: { type: String, enum: SeekerType, required: true },
    is_available: { type: Boolean },
    is_verified: { type: Boolean },
    averageRating: { type: Number, default: 0 },
    ratingsCount: { type: Number, default: 0 },
}, { timestamps: true });
const seekerModel = mongoose_1.default.models.Seeker || mongoose_1.default.model("Seeker", seekerSchema);
exports.default = seekerModel;
