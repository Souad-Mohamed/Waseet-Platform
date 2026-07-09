import z from 'zod'

export const updateSettingsSchema = {
  body: z.object({
    notification: z.boolean().optional(),
    sound: z.boolean().optional(),
    whatsapp_notifications: z.boolean().optional(),
  }).required()
}



export type UpdateSettingsSchemaType = z.infer<typeof updateSettingsSchema.body>
