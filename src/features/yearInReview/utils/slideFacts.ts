/** How a book's length compares to the year's average, e.g. "2.1x your average length". */
export function compareToAverage(
	pages: number,
	averagePages: number | null,
): string | null {
	if (!averagePages) return null;

	const ratio = pages / averagePages;
	if (ratio >= 1.1) return `${ratio.toFixed(1)}x your average length`;
	if (ratio <= 0.9) return `${Math.round(ratio * 100)}% of your average length`;
	return "About your average length";
}

/** Rounded pages read per day, or null without a page count. */
export function getPagesPerDay(pages: number | null, days: number) {
	return pages ? Math.round(pages / days) : null;
}
