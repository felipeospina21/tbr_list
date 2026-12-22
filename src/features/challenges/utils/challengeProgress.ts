import {
	CHALLENGE_PERIODS,
	CHALLENGE_TYPES,
	type ChallengePeriod,
	type ChallengeStatus,
	type ChallengeType,
} from "../types/challenge.types";

const DAY_MS = 86_400_000;
const MAX_RANGE_YEARS = 5;

export const TYPES_WITH_TARGET: readonly ChallengeType[] = [
	"genre",
	"mood",
	"author",
];

export const TYPE_LABELS: Record<ChallengeType, string> = {
	books: "Books",
	pages: "Pages",
	genre: "Genre",
	mood: "Mood",
	series: "Series",
	author: "Author",
};

export const PERIOD_LABELS: Record<ChallengePeriod, string> = {
	week: "This week",
	month: "This month",
	year: "This year",
	custom: "Custom",
};

export const isChallengeType = (value: string): value is ChallengeType =>
	(CHALLENGE_TYPES as readonly string[]).includes(value);

export const isChallengePeriod = (value: string): value is ChallengePeriod =>
	(CHALLENGE_PERIODS as readonly string[]).includes(value);

export const needsTarget = (type: ChallengeType) =>
	TYPES_WITH_TARGET.includes(type);

/** 0 to 100, capped once the goal is met. */
export function getChallengePercent(finished: number, goal: number): number {
	if (goal <= 0) return 0;
	return Math.min(100, Math.round((finished / goal) * 100));
}

const toDay = (date: Date) => date.toISOString().slice(0, 10);

/** Start and end (inclusive) of a preset period around `now`, in UTC. */
export function getPresetRange(
	period: Exclude<ChallengePeriod, "custom">,
	now: Date = new Date(),
): { startDate: string; endDate: string } {
	const year = now.getUTCFullYear();
	const month = now.getUTCMonth();

	if (period === "year") {
		return {
			startDate: toDay(new Date(Date.UTC(year, 0, 1))),
			endDate: toDay(new Date(Date.UTC(year, 11, 31))),
		};
	}

	if (period === "month") {
		return {
			startDate: toDay(new Date(Date.UTC(year, month, 1))),
			// Day 0 of next month is the last day of this one.
			endDate: toDay(new Date(Date.UTC(year, month + 1, 0))),
		};
	}

	// ISO week: Monday to Sunday.
	const today = Date.UTC(year, month, now.getUTCDate());
	const sinceMonday = (now.getUTCDay() + 6) % 7;
	const monday = today - sinceMonday * DAY_MS;
	return {
		startDate: toDay(new Date(monday)),
		endDate: toDay(new Date(monday + 6 * DAY_MS)),
	};
}

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isValidDay(value: string): boolean {
	if (!DAY_PATTERN.test(value)) return false;
	const date = new Date(`${value}T00:00:00Z`);
	return !Number.isNaN(date.getTime()) && toDay(date) === value;
}

/** Returns an error message, or null when the range is usable. */
export function validateRange(
	startDate: string,
	endDate: string,
): string | null {
	if (!isValidDay(startDate) || !isValidDay(endDate)) {
		return "Pick a start and an end date.";
	}
	if (endDate < startDate) return "The end date must not be before the start.";

	const limit = new Date(`${startDate}T00:00:00Z`);
	limit.setUTCFullYear(limit.getUTCFullYear() + MAX_RANGE_YEARS);
	if (new Date(`${endDate}T00:00:00Z`) > limit) {
		return `A challenge can span at most ${MAX_RANGE_YEARS} years.`;
	}
	return null;
}

/** Instants for `[from, to)`: start of the first day to the end of the last. */
export function getRangeBounds(startDate: string, endDate: string) {
	return {
		from: new Date(`${startDate}T00:00:00Z`),
		to: new Date(new Date(`${endDate}T00:00:00Z`).getTime() + DAY_MS),
	};
}

export function getChallengeStatus(
	{
		endDate,
		goal,
		progress,
	}: { endDate: string; goal: number; progress: number },
	now: Date = new Date(),
): ChallengeStatus {
	if (progress >= goal) return "completed";
	return endDate < toDay(now) ? "past" : "active";
}

const plural = (count: number, one: string, many = `${one}s`) =>
	count === 1 ? one : many;

const number = (value: number) => value.toLocaleString("en-US");

/** Unit of the progress count, e.g. "books" or "pages". */
export function getUnitLabel(type: ChallengeType, count: number): string {
	if (type === "pages") return plural(count, "page");
	if (type === "series") return "series";
	return plural(count, "book");
}

export function getChallengeTitle(
	type: ChallengeType,
	goal: number,
	target: string | null,
): string {
	const unit = getUnitLabel(type, goal);
	const amount = number(goal);
	const name = target ?? "";

	if (type === "pages") return `Read ${amount} ${unit}`;
	if (type === "series") return `Finish ${amount} ${unit}`;
	if (type === "genre") return `Read ${amount} ${name} ${unit}`;
	if (type === "mood") return `Read ${amount} ${name} ${unit}`;
	if (type === "author") return `Read ${amount} ${unit} by ${name}`;
	return `Read ${amount} ${unit}`;
}

const MONTHS = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec",
];

const formatDay = (value: string, withYear: boolean) => {
	const [year, month, day] = value.split("-").map(Number);
	return `${MONTHS[month - 1]} ${day}${withYear ? `, ${year}` : ""}`;
};

export function formatDateRange(startDate: string, endDate: string): string {
	const sameYear = startDate.slice(0, 4) === endDate.slice(0, 4);
	return `${formatDay(startDate, !sameYear)} - ${formatDay(endDate, true)}`;
}

export interface SeriesSessionRow {
	bookId: string;
	seriesId: number | null;
	seriesName: string;
	seriesCount: number | null;
	status: string;
	finishedAt: Date | null;
}

/**
 * Series whose last book was finished inside `[from, to)`. A series is
 * complete when every book of it is finished: its declared size, or the books
 * we know of when that is larger (same rule as the stats series progress).
 */
export function countCompletedSeries(
	rows: readonly SeriesSessionRow[],
	from: Date,
	to: Date,
): number {
	const series = new Map<
		string,
		{ total: number; known: Set<string>; finished: Map<string, number> }
	>();

	for (const row of rows) {
		const key =
			row.seriesId !== null
				? `id:${row.seriesId}`
				: `name:${row.seriesName.toLowerCase()}`;
		const entry = series.get(key) ?? {
			total: 0,
			known: new Set<string>(),
			finished: new Map<string, number>(),
		};
		entry.known.add(row.bookId);
		entry.total = Math.max(entry.total, row.seriesCount ?? 0);
		if (row.status === "finished") {
			const at = row.finishedAt?.getTime() ?? 0;
			entry.finished.set(
				row.bookId,
				Math.max(at, entry.finished.get(row.bookId) ?? 0),
			);
		}
		series.set(key, entry);
	}

	let completed = 0;
	for (const { total, known, finished } of series.values()) {
		if (finished.size === 0 || finished.size < Math.max(total, known.size)) {
			continue;
		}
		const lastFinish = Math.max(...finished.values());
		if (lastFinish >= from.getTime() && lastFinish < to.getTime()) {
			completed += 1;
		}
	}
	return completed;
}

/** Dates stored for a new challenge: computed for presets, as given for custom. */
export function resolveRange(
	period: ChallengePeriod,
	startDate: string | undefined,
	endDate: string | undefined,
	now: Date = new Date(),
): { startDate: string; endDate: string } {
	if (period === "custom") {
		return { startDate: startDate ?? "", endDate: endDate ?? "" };
	}
	return getPresetRange(period, now);
}
