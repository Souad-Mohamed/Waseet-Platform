// import { NextFunction, Request, Response } from "express";
// import { ZodType } from "zod";
// import AppError from "../utils/classError";

// type ReqType = keyof Request;
// type SchemaType = Partial<Record<ReqType, ZodType<any>>>;

// export const Validation = (schema: SchemaType) => {
//   return (req: Request, res: Response, next: NextFunction) => {
//     const validationErrors: any[] = [];

//     for (const key of Object.keys(schema) as ReqType[]) {
//       if (!schema[key]) continue; // skip if no schema for this key

//       const result = schema[key].safeParse(req[key]);
//       if (!result.success) {
//         validationErrors.push(result.error);
//       }
//     }

//     if (validationErrors.length) {
//       throw new AppError(validationErrors.map(err => err.format ? err.format() : err), 400);
//     }

//     next();
//   };
// };


import { Request, Response, NextFunction } from "express";
import { ZodType, ZodError } from "zod";
import AppError from "../utils/classError";

type ReqType = keyof Pick<Request, "body" | "query" | "params">;

type SchemaType = Partial<Record<ReqType, ZodType>>;

export const Validation = (schema: SchemaType) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const errors: string[] = [];

      // 🔥 ensure req.body always exists
      req.body = req.body || {};

      // 🔥 handle files safely
      if (req.file) {
        req.body.attachments = req.file;
      }

      if (req.files) {
        req.body.attachments = req.files;
      }

      for (const key of Object.keys(schema) as ReqType[]) {
        const validator = schema[key];
        if (!validator) continue;

        const dataToValidate = req[key] ?? {}; // 👈 important fix

        const result = validator.safeParse(dataToValidate);

        if (!result.success) {
          const zodError: ZodError = result.error;

          const fieldErrors = zodError.issues.map(
            (e) => `${e.path.join(".")}: ${e.message}`
          );

          errors.push(...fieldErrors);
        } else {
          // 🔥 use parsed (supports transform)
          (req as any)[key] = result.data;
        }
      }

      if (errors.length > 0) {
        return next(new AppError(errors.join(", "), 400));
      }

      next();
    } catch (err) {
      return next(new AppError("Validation middleware failed", 500));
    }
  };
};