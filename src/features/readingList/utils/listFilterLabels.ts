import { fromDateInput } from "../../stats/utils/dateInput";
import { formatDate } from "../../stats/utils/formatDate";
import type { BookLength, ListFilters, SeriesFilter } from "./listFilters";

export const LENGTH_LABELS: Record<BookLength, string> = {
	short: "Short (<300p)",
	medium: "Medium",
	long: "Long (>500p)",
};

export const SERIES_LABELS: Record<SeriesFilter, string> = {
	standalone: "Standalone",
	series: "In a series",
};

const languageNames = new Intl.DisplayNames(["en"], { type: "language" });

export function formatLanguage(code: string) {
	try {
		return languageNames.of(code) ?? code;
	} catch {
		return code;
	}
}

/** Tags are stored lowercase; show them capitalized. */
export function formatTag(tag: string) {
	return tag.charAt(0).toUpperCase() + tag.slice(1);
}

function formatDay(value: string) {
	const iso = fromDateInput(value);
	return iso ? formatDate(new Date(iso)) : value;
}

export function describeFinished(filters: ListFilters) {
	if (filters.finishedYear !== null) return String(filters.finishedYear);

	const { finishedFrom: from, finishedTo: to } = filters;
	if (from && to) return `${formatDay(from)} - ${formatDay(to)}`;
	if (from) return `From ${formatDay(from)}`;
	if (to) return `Until ${formatDay(to)}`;
	return null;
}

export function describeFilters(filters: ListFilters) {
	return [
		...filters.moods.map(formatTag),
		filters.genre && formatTag(filters.genre),
		filters.length && LENGTH_LABELS[filters.length],
		filters.series && SERIES_LABELS[filters.series],
		filters.language && formatLanguage(filters.language),
		describeFinished(filters),
	].filter((label): label is string => !!label);
}
