import { MAX_SEARCHES } from "../constants";
import type { TasteProfile } from "../types/suggestions.types";
import { topTags } from "./buildTasteProfile";

export type SuggestionSearch = {
	query: string;
	/** Hardcover attributes to search, with a weight and typo tolerance each.
	 * Hardcover ignores `fields` unless all three are given. */
	fields: string;
	weights: string;
	typos: string;
	sort: string;
};

const POPULAR = "_text_match:desc,users_count:desc";

/**
 * The Hardcover searches that look for books like the reader's taste:
 * genre and mood pairs searched only in those attributes, and the authors
 * the reader likes most.
 */
export function buildSearches(profile: TasteProfile): SuggestionSearch[] {
	const [genre, secondGenre] = topTags(profile.genres, 2);
	const [mood, secondMood] = topTags(profile.moods, 2);
	const [author, secondAuthor] = topTags(profile.authors, 2);

	const searches: SuggestionSearch[] = [];

	const tagSearch = (...tags: (string | undefined)[]) => {
		const query = tags.filter(Boolean).join(" ");
		if (query) {
			searches.push({
				query,
				fields: "genres,moods",
				weights: "1,1",
				typos: "0,0",
				sort: POPULAR,
			});
		}
	};

	tagSearch(genre, mood);
	tagSearch(genre, secondMood);
	tagSearch(secondGenre, mood);

	for (const name of [author, secondAuthor]) {
		if (name) {
			searches.push({
				query: name,
				fields: "author_names",
				weights: "1",
				typos: "1",
				sort: POPULAR,
			});
		}
	}

	return searches.slice(0, MAX_SEARCHES);
}
