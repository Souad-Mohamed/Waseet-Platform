import z from "zod";
import mongoose from "mongoose";

// ================= ObjectId helper =================
const objectId = z.string().refine(
  (val) => mongoose.Types.ObjectId.isValid(val),
  {
    message: "Invalid ObjectId",
  }
);

// ================= RATING TRANSFORM =================
const ratingSchema = z
  .union([z.string(), z.number()]) // يقبل string أو number
  .transform((val) => Number(val)) // نحوله لرقم
  .refine((val) => !isNaN(val), {
    message: "Rating must be a number",
  })
  .refine((val) => val >= 1 && val <= 5, {
    message: "Rating must be between 1 and 5",
  });

// ================= CREATE =================
export const createRatingSchema = {
  body: z.object({
    requestId: objectId,
    seekerId: objectId,
    rating: ratingSchema,
    comment: z.string().max(500).optional(),
  }),
};

// ================= UPDATE =================
export const updateRatingSchema = {
  params: z.object({
    ratingId: objectId,
  }),

  body: z.object({
    rating: ratingSchema.optional(),
    comment: z.string().max(500).optional(),
  }),
};

// ================= DELETE =================
export const deleteRatingSchema = {
  params: z.object({
    ratingId: objectId,
  }),
};

// ================= GET =================
export const getSeekerRatingsSchema = {
  params: z.object({
    seekerId: objectId,
  }),
};

// ================= TYPES =================
export type CreateRatingSchemaType = z.infer<
  typeof createRatingSchema.body
>;

export type UpdateRatingSchemaType = z.infer<
  typeof updateRatingSchema.body
>;

export type DeleteRatingSchemaType = z.infer<
  typeof deleteRatingSchema.params
>;

export type GetSeekerRatingsSchemaType = z.infer<
  typeof getSeekerRatingsSchema.params
>;
