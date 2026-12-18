import { z } from "zod";

export const dismissSuggestionSchema = z.object({
	bookId: z.string().min(1),
});

export const addSuggestedBookSchema = z.object({
	title: z.string().min(1),
	author: z.string(),
});

export type AddSuggestedBookPayload = z.infer<typeof addSuggestedBookSchema>;
