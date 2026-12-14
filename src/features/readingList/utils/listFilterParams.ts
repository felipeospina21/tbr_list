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
} as const;

function oneOf<T extends string>(values: readonly T[], value: string | null) {
	return value !== null && (values as readonly string[]).includes(value)
		? (value as T)
		: null;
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

	return next;
}

export function clearListFilters(params: URLSearchParams) {
	return writeListFilters(params, EMPTY_FILTERS);
}
