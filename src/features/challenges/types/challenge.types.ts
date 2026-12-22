export interface ChallengeProgress {
	id: string;
	year: number;
	goal: number;
	genre: string | null;
	/** Books finished in the year (and genre, if set). */
	finished: number;
}
