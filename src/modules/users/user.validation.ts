import z from 'zod'

export const sendOtpSchema = {
  body: z.object({
    phone: z.string().regex(/^(?:\+20|0)?1[0125][0-9]{8}$/).trim(),
  }).required()
}
export const verifyOtpSchema = {
  body: z.object({
    phone: z.string().regex(/^(?:\+20|0)?1[0125][0-9]{8}$/).trim(),
    otp: z.string().regex(/^\d{6}$/).trim(),
  }).required()
}
export const updateUserValidation = {
body:z.object({
  firstName: z.string().min(3).max(50).optional(),
  lastName: z.string().min(3).max(50).optional(),
  age: z.number().optional(),
  gender: z.enum(["male", "female"]).optional(),
  city: z.string().optional(),
  location: z.string().optional(),
  type: z.enum(["jobseeker", "employer", "client"]).optional(),
  bio: z.string().optional(),
  profileImage: z.string().optional(),
  filename:z.string().optional(),
  originalname:z.string().optional(),
})
}

export type VerifyOtpSchemaType = z.infer<typeof verifyOtpSchema.body>
export type SendOtpSchemaType = z.infer<typeof sendOtpSchema.body>
export type UpdateUserSchemaType = z.infer<typeof updateUserValidation.body>
