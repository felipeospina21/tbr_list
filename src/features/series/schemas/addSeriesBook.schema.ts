import { z } from "zod";

export const addSeriesBookSchema = z.object({
	seriesId: z.number().int().positive(),
	seriesName: z.string().min(1),
	position: z.number().int().nonnegative(),
	title: z.string().min(1),
	author: z.string(),
	/** Language of the book the reader just finished. */
	language: z
		.string()
		.regex(/^[a-z]{2}$/)
		.nullable(),
	type: z.enum(["to_be_read", "reading"]),
});

export type AddSeriesBookPayload = z.infer<typeof addSeriesBookSchema>;
