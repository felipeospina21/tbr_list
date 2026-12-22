import { z } from "zod";
import { CHALLENGE_PERIODS, CHALLENGE_TYPES } from "../types/challenge.types";
import { needsTarget, validateRange } from "../utils/challengeProgress";

export const createChallengeSchema = z
	.object({
		type: z.enum(CHALLENGE_TYPES),
		period: z.enum(CHALLENGE_PERIODS),
		/** Derived on the server for series challenges. */
		goal: z.number().int().min(1).max(100_000).optional(),
		/** Genre, mood, author or series name. */
		target: z.string().trim().max(200).optional(),
		/** Series "next book" mode: the one book to finish. */
		bookId: z.uuid().optional(),
		/** `YYYY-MM-DD`, only read for the custom period. */
		startDate: z.string().optional(),
		endDate: z.string().optional(),
	})
	.superRefine((value, ctx) => {
		if (needsTarget(value.type) && !value.target) {
			ctx.addIssue({
				code: "custom",
				path: ["target"],
				message: "This challenge needs a genre, mood, author or series.",
			});
		}

		if (value.type !== "series" && value.goal === undefined) {
			ctx.addIssue({
				code: "custom",
				path: ["goal"],
				message: "This challenge needs a goal.",
			});
		}

		if (value.type !== "series" && value.bookId) {
			ctx.addIssue({
				code: "custom",
				path: ["bookId"],
				message: "Only series challenges can track a single book.",
			});
		}

		if (value.period === "custom") {
			const error = validateRange(value.startDate ?? "", value.endDate ?? "");
			if (error) {
				ctx.addIssue({ code: "custom", path: ["endDate"], message: error });
			}
		}
	});

export const deleteChallengeSchema = z.object({ id: z.uuid() });

export type CreateChallengePayload = z.input<typeof createChallengeSchema>;
