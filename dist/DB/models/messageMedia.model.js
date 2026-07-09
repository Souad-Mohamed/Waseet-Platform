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
const messageMediaSchema = new mongoose_1.default.Schema({
    messageID: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Message",
        required: true,
    },
    mediaType: {
        type: String,
        enum: Object.values(MediaType),
        required: true,
    },
    mediaURL: {
        type: String,
        required: true,
    },
}, { timestamps: true });
const messageMediaModel = mongoose_1.default.models.MessageMedia ||
    mongoose_1.default.model("MessageMedia", messageMediaSchema);
exports.default = messageMediaModel;
