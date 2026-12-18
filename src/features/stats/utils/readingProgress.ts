/** From here on, ask whether the book is finished. */
export const FINISH_REMINDER_PERCENT = 85;

export type ProgressMode = "percent" | "page";

export type ParsedProgress = { percent: number } | { error: string };

export function percentToPage(percent: number, pages: number) {
	return Math.round((percent / 100) * pages);
}

export function pageToPercent(page: number, pages: number) {
	return (page / pages) * 100;
}

/** Turns what the user typed (a percentage or a page number) into a percentage. */
export function parseProgress(
	input: string,
	mode: ProgressMode,
	pages: number | null,
): ParsedProgress {
	const value = Number(input.trim());

	if (input.trim() === "" || !Number.isFinite(value) || value < 0) {
		return { error: "Enter a number." };
	}

	if (mode === "percent") {
		return value > 100
			? { error: "A percentage cannot be over 100." }
			: { percent: value };
	}

	if (!pages) return { error: "This book has no page count." };
	if (!Number.isInteger(value)) return { error: "Enter a whole page number." };

	return value > pages
		? { error: `This book has ${pages} pages.` }
		: { percent: pageToPercent(value, pages) };
}

export function shouldRemindToFinish(percent: number | null) {
	return percent !== null && percent >= FINISH_REMINDER_PERCENT;
}

/** "53%", or "53% · page 213 of 400" when the page count is known. */
export function describeProgress(percent: number, pages: number | null) {
	const rounded = `${Math.round(percent)}%`;
	return pages
		? `${rounded} · page ${percentToPage(percent, pages)} of ${pages}`
		: rounded;
}
