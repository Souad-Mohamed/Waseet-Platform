"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.messageSchema = void 0;
const zod_1 = __importDefault(require("zod"));
exports.messageSchema = zod_1.default.object({
    content: zod_1.default.string().min(1, "Message Connot be Empty").max(500, "Message Connot be More than 500"),
    sendTo: zod_1.default.string(),
    media: zod_1.default.any().optional()
});
