import { searchHardcoverDocuments } from "@/features/search/api/searchHardcoverDocuments";
import { CANDIDATES_PER_QUERY, SEARCH_DELAY_MS } from "../constants";
import type {
	Candidate,
	LibraryRow,
	Suggestion,
} from "../types/suggestions.types";
import { buildSearches } from "../utils/buildSearches";
import { buildTasteProfile, isProfileEmpty } from "../utils/buildTasteProfile";
import { normalizeKey } from "../utils/normalizeKey";
import {
	type OwnedBooks,
	rankSuggestions,
	titleKeys,
} from "../utils/rankSuggestions";
import { selectTasteSources } from "../utils/selectTasteSources";
import { getDismissedIds } from "./dismissals";
import { getLibraryRows } from "./getLibraryRows";
import { toCandidate } from "./toCandidate";

export type SuggestionDeps = {
	getRowsFn?: (userId: string) => Promise<LibraryRow[]>;
	searchFn?: typeof searchHardcoverDocuments;
	getDismissedFn?: (userId: string) => Promise<ReadonlySet<string>>;
	/** Pause between searches. */
	delayMs?: number;
};

function ownedBooks(rows: readonly LibraryRow[]): OwnedBooks {
	return {
		titles: new Set(rows.flatMap((row) => titleKeys(row.title))),
		series: new Set(
			rows.flatMap((row) =>
				row.seriesName ? [normalizeKey(row.seriesName)] : [],
			),
		),
	};
}

/**
 * Books like the reader's recent reads: builds a taste profile from the
 * lists, looks for matches on Hardcover and ranks them. A search that fails
 * is skipped, so a rate limit costs some results instead of all of them.
 */
export async function getSuggestions(
	userId: string,
	deps: SuggestionDeps = {},
): Promise<Suggestion[]> {
	const getRowsFn = deps.getRowsFn ?? getLibraryRows;
	const searchFn = deps.searchFn ?? searchHardcoverDocuments;
	const getDismissedFn = deps.getDismissedFn ?? getDismissedIds;
	const delayMs = deps.delayMs ?? SEARCH_DELAY_MS;

	const [rows, dismissed] = await Promise.all([
		getRowsFn(userId),
		getDismissedFn(userId),
	]);
	const profile = buildTasteProfile(selectTasteSources(rows));
	if (isProfileEmpty(profile)) return [];

	const candidates: Candidate[] = [];

	// One at a time: Hardcover rate-limits bursts.
	for (const [i, search] of buildSearches(profile).entries()) {
		if (i > 0 && delayMs > 0) {
			await new Promise((resolve) => setTimeout(resolve, delayMs));
		}

		try {
			const documents = await searchFn(search.query, CANDIDATES_PER_QUERY, {
				fields: search.fields,
				weights: search.weights,
				typos: search.typos,
				sort: search.sort,
			});
			for (const document of documents) {
				const candidate = toCandidate(document);
				if (candidate && !dismissed.has(candidate.id)) {
					candidates.push(candidate);
				}
			}
		} catch (error) {
			console.warn("Suggestion search failed", search.query, error);
		}
	}

	return rankSuggestions(candidates, profile, ownedBooks(rows));
}
