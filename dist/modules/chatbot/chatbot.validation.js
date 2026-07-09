"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.clientFieldsValidation = exports.employerFieldsValidation = exports.chatbotFieldsValidation = exports.chatbotAnswerSchema = void 0;
const zod_1 = require("zod");
exports.chatbotAnswerSchema = zod_1.z.object({
    sessionId: zod_1.z.string().optional(),
    answer: zod_1.z
        .union([
        zod_1.z.string().min(1).max(200).transform(v => v.trim()),
        zod_1.z.number(),
        zod_1.z.object({
            lat: zod_1.z.number().min(-90).max(90),
            lng: zod_1.z.number().min(-180).max(180),
        }),
    ])
        .optional()
        .nullable()
        .or(zod_1.z.literal("")),
});
exports.chatbotFieldsValidation = {
    firstName: zod_1.z.string().min(2).max(30).transform(v => v.trim()),
    lastName: zod_1.z.string().min(2).max(30).transform(v => v.trim()),
    age: zod_1.z
        .union([zod_1.z.string(), zod_1.z.number()])
        .transform((val) => Number(val))
        .refine((val) => val >= 10 && val <= 100, {
        message: "العمر لازم يكون بين 10 و 100",
    }),
    gender: zod_1.z.enum(["male", "female"]).optional(),
    city: zod_1.z.enum(["القاهرة", "الإسكندرية", "الجيزة", "أخرى"]).optional(),
    customCity: zod_1.z.string().min(2).max(50),
    location: zod_1.z.object({
        lat: zod_1.z.number().min(-90).max(90),
        lng: zod_1.z.number().min(-180).max(180),
    }),
    type: zod_1.z.enum(["normal", "technical"]).optional(),
    bio: zod_1.z.string().min(5).max(300),
    customJob: zod_1.z.string().min(2).max(50),
};
exports.employerFieldsValidation = {
    firstName: zod_1.z.string().min(2).max(30).transform(v => v.trim()),
    lastName: zod_1.z.string().min(2).max(30).transform(v => v.trim()),
    age: zod_1.z
        .union([zod_1.z.string(), zod_1.z.number()])
        .transform((val) => Number(val))
        .refine((val) => val >= 10 && val <= 100, {
        message: "العمر لازم يكون بين 10 و 100",
    }),
    gender: zod_1.z.enum(["male", "female"]).optional(),
    city: zod_1.z.enum(["القاهرة", "الإسكندرية", "الجيزة", "أخرى"]).optional(),
    customCity: zod_1.z.string().min(2).max(50),
    location: zod_1.z.object({
        lat: zod_1.z.number(),
        lng: zod_1.z.number(),
    }),
    companyName: zod_1.z.string().min(2).max(100),
    bio: zod_1.z.string().min(5).max(500),
};
exports.clientFieldsValidation = {
    firstName: zod_1.z
        .string()
        .min(2)
        .max(30)
        .optional()
        .transform(v => v?.trim()),
    lastName: zod_1.z
        .string()
        .min(2)
        .max(30)
        .optional()
        .transform(v => v?.trim()),
    age: zod_1.z
        .union([zod_1.z.string(), zod_1.z.number()])
        .optional()
        .transform(v => Number(v))
        .refine(v => !isNaN(v) && v >= 10 && v <= 100, {
        message: "العمر لازم يكون بين 10 و 100",
    }),
    gender: zod_1.z.enum(["male", "female"]).optional(),
    city: zod_1.z.enum(["القاهرة", "الإسكندرية", "الجيزة", "أخرى"]).optional(),
    customCity: zod_1.z.string().min(2).optional().or(zod_1.z.literal("")),
    location: zod_1.z
        .object({
        lat: zod_1.z.union([zod_1.z.number(), zod_1.z.string()]).transform(Number),
        lng: zod_1.z.union([zod_1.z.number(), zod_1.z.string()]).transform(Number),
    })
        .optional(),
};
