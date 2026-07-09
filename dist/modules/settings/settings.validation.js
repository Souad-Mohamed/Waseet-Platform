"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateSettingsSchema = void 0;
const zod_1 = __importDefault(require("zod"));
exports.updateSettingsSchema = {
    body: zod_1.default.object({
        notification: zod_1.default.boolean().optional(),
        sound: zod_1.default.boolean().optional(),
        whatsapp_notifications: zod_1.default.boolean().optional(),
    }).required()
};
