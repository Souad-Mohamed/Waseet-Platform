"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Validation = void 0;
const classError_1 = __importDefault(require("../utils/classError"));
const Validation = (schema) => {
    return (req, res, next) => {
        try {
            const errors = [];
            req.body = req.body || {};
            if (req.file) {
                req.body.attachments = req.file;
            }
            if (req.files) {
                req.body.attachments = req.files;
            }
            for (const key of Object.keys(schema)) {
                const validator = schema[key];
                if (!validator)
                    continue;
                const dataToValidate = req[key] ?? {};
                const result = validator.safeParse(dataToValidate);
                if (!result.success) {
                    const zodError = result.error;
                    const fieldErrors = zodError.issues.map((e) => `${e.path.join(".")}: ${e.message}`);
                    errors.push(...fieldErrors);
                }
                else {
                    req[key] = result.data;
                }
            }
            if (errors.length > 0) {
                return next(new classError_1.default(errors.join(", "), 400));
            }
            next();
        }
        catch (err) {
            return next(new classError_1.default("Validation middleware failed", 500));
        }
    };
};
exports.Validation = Validation;
