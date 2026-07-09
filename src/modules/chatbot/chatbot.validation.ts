import { z } from "zod";

// ===== Base Request Schema =====
export const chatbotAnswerSchema = z.object({
    sessionId: z.string().optional(),

  answer: z
    .union([
      z.string().min(1).max(200).transform(v => v.trim()),
      z.number(),
      z.object({
        lat: z.number().min(-90).max(90),
        lng: z.number().min(-180).max(180),
      }),
    ])
    .optional()
    .nullable()
    .or(z.literal("")), // 👈 مهم جدًا
});
// // ===== Dynamic Field Validation =====
export const chatbotFieldsValidation: Record<string, z.ZodTypeAny> = {
  firstName: z.string().min(2).max(30).transform(v => v.trim()),

  lastName: z.string().min(2).max(30).transform(v => v.trim()),

  age: z
    .union([z.string(), z.number()])
    .transform((val) => Number(val))
    .refine((val) => val >= 10 && val <= 100, {
      message: "العمر لازم يكون بين 10 و 100",
    }),

  gender: z.enum(["male", "female"]).optional(),

  city: z.enum(["القاهرة", "الإسكندرية", "الجيزة", "أخرى"]).optional(),

  customCity: z.string().min(2).max(50),

  location: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
  }),

  type: z.enum(["normal", "technical"]).optional(),

  bio: z.string().min(5).max(300),

  //job: z.enum(["نجار", "كهربائي", "سباك", "أخرى"]),

  customJob: z.string().min(2).max(50),
};

//******************************** */
export const employerFieldsValidation: Record<string, z.ZodTypeAny> = {
  firstName: z.string().min(2).max(30).transform(v => v.trim()),

  lastName: z.string().min(2).max(30).transform(v => v.trim()),

   age: z
    .union([z.string(), z.number()])
    .transform((val) => Number(val))
    .refine((val) => val >= 10 && val <= 100, {
      message: "العمر لازم يكون بين 10 و 100",
    }),

  gender: z.enum(["male", "female"]).optional(),

  city: z.enum(["القاهرة", "الإسكندرية", "الجيزة", "أخرى"]).optional(),

  customCity: z.string().min(2).max(50),

  location: z.object({
    lat: z.number(),
    lng: z.number(),
  }),

  companyName: z.string().min(2).max(100),

  bio: z.string().min(5).max(500),
};

//************************** */
export const clientFieldsValidation: Record<string, z.ZodTypeAny> = {
  firstName: z
    .string()
    .min(2)
    .max(30)
    .optional()
    .transform(v => v?.trim()),

  lastName: z
    .string()
    .min(2)
    .max(30)
    .optional()
    .transform(v => v?.trim()),

  age: z
    .union([z.string(), z.number()])
    .optional()
    .transform(v => Number(v))
    .refine(v => !isNaN(v) && v >= 10 && v <= 100, {
      message: "العمر لازم يكون بين 10 و 100",
    }),

  gender: z.enum(["male", "female"]).optional(),

  city: z.enum(["القاهرة", "الإسكندرية", "الجيزة", "أخرى"]).optional(),

  customCity: z.string().min(2).optional().or(z.literal("")),

  location: z
    .object({
      lat: z.union([z.number(), z.string()]).transform(Number),
      lng: z.union([z.number(), z.string()]).transform(Number),
    })
    .optional(),
};

// ===== Types =====
export type chatbotAnswerType = z.infer<typeof chatbotAnswerSchema>;
export type employerFieldsValidationType = z.infer<typeof employerFieldsValidation>;
export type clientFieldsValidationType = z.infer<typeof clientFieldsValidation>;
