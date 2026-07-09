"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSeekerRatingsSchema = exports.deleteRatingSchema = exports.updateRatingSchema = exports.createRatingSchema = void 0;
const zod_1 = __importDefault(require("zod"));
const mongoose_1 = __importDefault(require("mongoose"));
const objectId = zod_1.default.string().refine((val) => mongoose_1.default.Types.ObjectId.isValid(val), {
    message: "Invalid ObjectId",
});
const ratingSchema = zod_1.default
    .union([zod_1.default.string(), zod_1.default.number()])
    .transform((val) => Number(val))
    .refine((val) => !isNaN(val), {
    message: "Rating must be a number",
})
    .refine((val) => val >= 1 && val <= 5, {
    message: "Rating must be between 1 and 5",
});
exports.createRatingSchema = {
    body: zod_1.default.object({
        requestId: objectId,
        seekerId: objectId,
        rating: ratingSchema,
        comment: zod_1.default.string().max(500).optional(),
    }),
};
exports.updateRatingSchema = {
    params: zod_1.default.object({
        ratingId: objectId,
    }),
    body: zod_1.default.object({
        rating: ratingSchema.optional(),
        comment: zod_1.default.string().max(500).optional(),
    }),
};
exports.deleteRatingSchema = {
    params: zod_1.default.object({
        ratingId: objectId,
    }),
};
exports.getSeekerRatingsSchema = {
    params: zod_1.default.object({
        seekerId: objectId,
    }),
};
