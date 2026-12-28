/**
 * Pages gained by moving progress from one percent to another. Negative when
 * the reader corrects it down. Null when the book has no page count.
 */
export function getPagesGained(
	previousPercent: number | null,
	nextPercent: number,
	pages: number | null,
): number | null {
	if (!pages) return null;
	return Math.round((pages * (nextPercent - (previousPercent ?? 0))) / 100);
}

export type LoggedPages = { pages: number; at: Date };

/**
 * Pages a finished book adds on the day it was finished: whatever its logged
 * progress during that read did not already count. A book finished without
 * any logged progress counts in full.
 */
export function getRemainingPages(
	pages: number | null,
	logged: readonly LoggedPages[],
	startedAt: Date | null,
): number {
	if (!pages) return 0;

	// Only progress from this read: a re-read starts again from zero. There is
	// no upper bound, so progress logged after a backdated finish date is not
	// counted twice.
	const counted = logged
		.filter(({ at }) => !startedAt || at >= startedAt)
		.reduce((sum, { pages: gained }) => sum + gained, 0);

	return Math.max(0, pages - counted);
}
