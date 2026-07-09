"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatType = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
var ChatType;
(function (ChatType) {
    ChatType["dm"] = "dm";
    ChatType["service"] = "service";
})(ChatType || (exports.ChatType = ChatType = {}));
const chatSchema = new mongoose_1.default.Schema({
    chatType: {
        type: String,
        enum: Object.values(ChatType),
        required: true,
    },
    participants: [
        {
            type: mongoose_1.default.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
    ],
    name: { type: String, default: "محادثة جديدة" },
}, { timestamps: true });
const chatModel = mongoose_1.default.models.Chat || mongoose_1.default.model("Chat", chatSchema);
exports.default = chatModel;
