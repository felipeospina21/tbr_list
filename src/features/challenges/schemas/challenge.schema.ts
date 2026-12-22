import { z } from "zod";
import { CHALLENGE_PERIODS, CHALLENGE_TYPES } from "../types/challenge.types";
import { needsTarget, validateRange } from "../utils/challengeProgress";

export const createChallengeSchema = z
	.object({
		type: z.enum(CHALLENGE_TYPES),
		period: z.enum(CHALLENGE_PERIODS),
		goal: z.number().int().min(1).max(100_000),
		target: z.string().trim().max(80).optional(),
		/** `YYYY-MM-DD`, only read for the custom period. */
		startDate: z.string().optional(),
		endDate: z.string().optional(),
	})
	.superRefine((value, ctx) => {
		if (needsTarget(value.type) && !value.target) {
			ctx.addIssue({
				code: "custom",
				path: ["target"],
				message: "This challenge needs a genre, mood or author.",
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
