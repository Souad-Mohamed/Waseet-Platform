"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const messageSchema = new mongoose_1.default.Schema({
    chatID: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Chat",
        required: true,
    },
    senderID: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    message: {
        type: String,
        trim: true,
    },
    seen: {
        type: Boolean,
        default: false,
    },
    hasMedia: {
        type: Boolean,
        default: false,
    },
}, { timestamps: true });
messageSchema.pre("validate", function (next) {
    if (!this.message && !this.hasMedia) {
        return next(new Error("Message must have text or media"));
    }
    next();
});
const messageModel = mongoose_1.default.models.Message ||
    mongoose_1.default.model("Message", messageSchema);
exports.default = messageModel;
