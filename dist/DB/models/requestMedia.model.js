"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MediaType = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
var MediaType;
(function (MediaType) {
    MediaType["img"] = "img";
    MediaType["video"] = "video";
})(MediaType || (exports.MediaType = MediaType = {}));
const requestMediaSchema = new mongoose_1.default.Schema({
    requestID: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Request",
        required: true,
    },
    mediaType: { type: String, enum: MediaType, required: true },
    mediaURL: { type: String, required: true },
    deleteAt: {
        type: Date,
        default: null,
    },
}, { timestamps: true });
requestMediaSchema.index({ deleteAt: 1 }, { expireAfterSeconds: 0 });
const requestMediaModel = mongoose_1.default.models.RequestMedia ||
    mongoose_1.default.model("RequestMedia", requestMediaSchema);
exports.default = requestMediaModel;
