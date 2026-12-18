import { z } from "zod";

export const updateReadingProgressSchema = z.object({
	bookId: z.string().uuid(),
	percent: z.number().min(0).max(100),
});

export type UpdateReadingProgressPayload = z.infer<
	typeof updateReadingProgressSchema
>;
