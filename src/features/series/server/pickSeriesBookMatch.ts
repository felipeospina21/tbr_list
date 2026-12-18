import type { SearchBook } from "../../search/types/search.types";

function normalize(value: string) {
	return value
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, " ")
		.trim();
}

function matchesTitle(found: string, wanted: string) {
	const a = normalize(found);
	const b = normalize(wanted);
	return a.length > 0 && b.length > 0 && (a.includes(b) || b.includes(a));
}

function matchesAuthor(found: string, wanted: string) {
	const last = normalize(wanted).split(" ").pop();
	return Boolean(last) && normalize(found).includes(last as string);
}

/**
 * Picks the search result that is the wanted series book. A title match is
 * required (Google adds subtitles, so containment counts); a matching author
 * wins over a title-only match. Null when nothing fits, so the wrong book is
 * never added.
 */
export function pickSeriesBookMatch(
	results: readonly SearchBook[],
	wanted: { title: string; author: string },
): SearchBook | null {
	const titleMatches = results.filter((result) =>
		matchesTitle(result.title, wanted.title),
	);

	return (
		titleMatches.find((result) =>
			matchesAuthor(result.author, wanted.author),
		) ??
		titleMatches[0] ??
		null
	);
}
