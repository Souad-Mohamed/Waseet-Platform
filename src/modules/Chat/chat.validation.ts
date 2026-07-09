import z from "zod";

export const messageSchema = z.object({
    content: z.string().min(1, "Message Connot be Empty").max(500, "Message Connot be More than 500"),
    sendTo: z.string(),
    media: z.any().optional()
})