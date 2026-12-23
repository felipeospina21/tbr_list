const DAYS = [5, 12, 19, 26];
const DAY_MS = 24 * 60 * 60 * 1000;
const STARTED_DAYS_BEFORE_FINISH = 10;

export type PastReadSlot = {
	/** Index of the book in the input, so results can be matched back. */
	index: number;
	month: number;
	finishedAt: Date;
	startedReadingAt: Date;
};

/**
 * Spreads one year's books over its months.
 *
 * Pinned books keep their month. Each other book, in file order, goes to the
 * month holding the fewest books so far (earliest month on ties). With no
 * pins that is plain round-robin from January: 20 books fill months 1-12 and
 * then January-August again; with pins the rest fill around them.
 *
 * Future dates are never produced. Only months up to `now`'s month are used in
 * the current year: pinned later months are clamped to the current month, and
 * a date later than `now` itself is clamped to `now`.
 */
export function spreadYear(
	year: number,
	books: readonly { month?: number }[],
	now = new Date(),
): PastReadSlot[] {
	const lastMonth = year === now.getUTCFullYear() ? now.getUTCMonth() + 1 : 12;
	const counts = new Array<number>(lastMonth + 1).fill(0);
	const months = new Array<number>(books.length).fill(0);

	books.forEach((book, i) => {
		if (book.month === undefined) return;
		const month = Math.min(book.month, lastMonth);
		months[i] = month;
		counts[month] = (counts[month] ?? 0) + 1;
	});

	books.forEach((book, i) => {
		if (book.month !== undefined) return;
		let best = 1;
		for (let m = 2; m <= lastMonth; m++) {
			if ((counts[m] ?? 0) < (counts[best] ?? 0)) best = m;
		}
		months[i] = best;
		counts[best] = (counts[best] ?? 0) + 1;
	});

	const seen = new Array<number>(lastMonth + 1).fill(0);
	return months.map((month, index) => {
		const nth = seen[month] ?? 0;
		seen[month] = nth + 1;
		const day = DAYS[nth % DAYS.length] as number;
		const candidate = new Date(Date.UTC(year, month - 1, day, 12));
		const finishedAt = candidate > now ? new Date(now) : candidate;

		return {
			index,
			month,
			finishedAt,
			startedReadingAt: new Date(
				finishedAt.getTime() - STARTED_DAYS_BEFORE_FINISH * DAY_MS,
			),
		};
	});
}

/** Spreads rows from several years; slots come back in input order. */
export function spreadPastReads<T extends { year: number; month?: number }>(
	rows: readonly T[],
	now = new Date(),
): PastReadSlot[] {
	const result = new Array<PastReadSlot>(rows.length);
	const years = [...new Set(rows.map((row) => row.year))];

	for (const year of years) {
		const indexes = rows.flatMap((row, i) => (row.year === year ? [i] : []));
		const slots = spreadYear(
			year,
			indexes.map((i) => rows[i] as T),
			now,
		);
		slots.forEach((slot, j) => {
			const index = indexes[j] as number;
			result[index] = { ...slot, index };
		});
	}

	return result;
}
