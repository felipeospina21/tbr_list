export const CHALLENGE_TYPES = [
	"books",
	"pages",
	"genre",
	"mood",
	"series",
	"author",
] as const;
export type ChallengeType = (typeof CHALLENGE_TYPES)[number];

export const CHALLENGE_PERIODS = ["week", "month", "year", "custom"] as const;
export type ChallengePeriod = (typeof CHALLENGE_PERIODS)[number];

export type ChallengeStatus = "active" | "completed" | "past";

export interface ChallengeProgress {
	id: string;
	type: ChallengeType;
	period: ChallengePeriod;
	/** Inclusive UTC day bounds, `YYYY-MM-DD`. */
	startDate: string;
	endDate: string;
	goal: number;
	/** Genre, mood, author or series name for the types that need one. */
	target: string | null;
	/** Set for a series challenge that tracks one book ("next book" mode). */
	bookId: string | null;
	bookTitle: string | null;
	/** Books or pages reached, depending on the type. */
	progress: number;
}
