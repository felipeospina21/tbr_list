import { z } from "zod";

const optionalText = z
	.string()
	.trim()
	.transform((value) => (value === "" ? undefined : value))
	.optional();

/** One CSV row. Columns arrive as strings, so numbers are coerced. */
export const pastReadRowSchema = z.object({
	year: z.coerce
		.number({ error: "year must be a number" })
		.int()
		.min(1900, "year must be 1900 or later")
		.max(new Date().getUTCFullYear(), "year cannot be in the future"),
	title: z.string().trim().min(1, "title is required"),
	author: z.string().trim().min(1, "author is required"),
	isbn: optionalText,
	month: z
		.string()
		.trim()
		.optional()
		.transform((value) => (value ? Number(value) : undefined))
		.pipe(
			z
				.number({ error: "month must be a number" })
				.int()
				.min(1, "month must be 1-12")
				.max(12, "month must be 1-12")
				.optional(),
		),
});

export type PastReadRow = z.infer<typeof pastReadRowSchema>;
