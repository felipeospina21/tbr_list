import {
	BOOK_LENGTHS,
	type BookLength,
	EMPTY_FILTERS,
	type ListFilters,
	normalizeTag,
	SERIES_FILTERS,
	type SeriesFilter,
} from "./listFilters";

const PARAM = {
	mood: "mood",
	genre: "genre",
	length: "length",
	series: "series",
	language: "lang",
	finishedYear: "fy",
	finishedFrom: "from",
	finishedTo: "to",
} as const;

function oneOf<T extends string>(values: readonly T[], value: string | null) {
	return value !== null && (values as readonly string[]).includes(value)
		? (value as T)
		: null;
}

function parseYear(value: string | null) {
	return value !== null && /^\d{4}$/.test(value) ? Number(value) : null;
}

/** A real `YYYY-MM-DD` day, so "2025-02-30" is rejected. */
function parseDay(value: string | null) {
	if (value === null || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;

	const [year, month, day] = value.split("-").map(Number);
	const date = new Date(year, month - 1, day);
	const valid =
		date.getFullYear() === year &&
		date.getMonth() === month - 1 &&
		date.getDate() === day;

	return valid ? value : null;
}

/** A year wins over a range; a range with from after to loses its `from`. */
function parseFinished(params: URLSearchParams) {
	const finishedYear = parseYear(params.get(PARAM.finishedYear));
	if (finishedYear !== null) {
		return { finishedYear, finishedFrom: null, finishedTo: null };
	}

	const from = parseDay(params.get(PARAM.finishedFrom));
	const to = parseDay(params.get(PARAM.finishedTo));
	const swapped = from !== null && to !== null && from > to;

	return {
		finishedYear: null,
		finishedFrom: swapped ? null : from,
		finishedTo: to,
	};
}

/** Reads filters from the URL; unknown values are ignored. */
export function parseListFilters(params: URLSearchParams): ListFilters {
	const tags = (name: string) => [
		...new Set(params.getAll(name).map(normalizeTag).filter(Boolean)),
	];
	const language = params.get(PARAM.language);

	return {
		moods: tags(PARAM.mood),
		genre: tags(PARAM.genre)[0] ?? null,
		length: oneOf<BookLength>(BOOK_LENGTHS, params.get(PARAM.length)),
		series: oneOf<SeriesFilter>(SERIES_FILTERS, params.get(PARAM.series)),
		language: language && /^[a-z]{2}$/.test(language) ? language : null,
		...parseFinished(params),
	};
}

/** Returns a copy of `params` with the filter params replaced. */
export function writeListFilters(
	params: URLSearchParams,
	filters: ListFilters,
): URLSearchParams {
	const next = new URLSearchParams(params);

	for (const name of Object.values(PARAM)) next.delete(name);
	for (const mood of filters.moods) next.append(PARAM.mood, mood);
	if (filters.genre) next.set(PARAM.genre, filters.genre);
	if (filters.length) next.set(PARAM.length, filters.length);
	if (filters.series) next.set(PARAM.series, filters.series);
	if (filters.language) next.set(PARAM.language, filters.language);
	if (filters.finishedYear !== null) {
		next.set(PARAM.finishedYear, String(filters.finishedYear));
	} else {
		if (filters.finishedFrom)
			next.set(PARAM.finishedFrom, filters.finishedFrom);
		if (filters.finishedTo) next.set(PARAM.finishedTo, filters.finishedTo);
	}

	return next;
}

export function clearListFilters(params: URLSearchParams) {
	return writeListFilters(params, EMPTY_FILTERS);
}
