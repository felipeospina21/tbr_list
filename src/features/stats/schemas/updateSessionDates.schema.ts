import { z } from "zod";

export const updateSessionDatesSchema = z.object({
	bookId: z.string().uuid(),
	startedReadingAt: z.iso.datetime().nullable(),
	/** Finished or dropped date, depending on where the book is. */
	endedAt: z.iso.datetime().nullable(),
});

export type UpdateSessionDatesPayload = z.infer<
	typeof updateSessionDatesSchema
>;
