import { z } from "zod";

export const createChallengeSchema = z.object({
	year: z.number().int().min(2000).max(2100),
	goal: z.number().int().min(1).max(1000),
	genre: z
		.string()
		.trim()
		.max(60)
		.transform((value) => value.toLowerCase())
		.optional()
		.transform((value) => value || null),
});

export const deleteChallengeSchema = z.object({ id: z.uuid() });

export type CreateChallengePayload = z.input<typeof createChallengeSchema>;
