import { SECONDARY_GENRE_FACTOR } from "../constants";
import type {
	Signal,
	TasteProfile,
	TasteSource,
} from "../types/suggestions.types";
import { normalizeKey } from "./normalizeKey";

type Contribution = { weight: number; title: string };

function add(
	totals: Map<string, Signal & { best: number }>,
	tag: string,
	{ weight, title }: Contribution,
) {
	if (!tag || weight <= 0) return;

	const current = totals.get(tag) ?? { weight: 0, because: title, best: 0 };
	current.weight += weight;
	// The book that adds most is the one named in the reason.
	if (weight > current.best) {
		current.best = weight;
		current.because = title;
	}
	totals.set(tag, current);
}

function toSignals(totals: Map<string, Signal & { best: number }>) {
	return new Map<string, Signal>(
		[...totals].map(([tag, { weight, because }]) => [tag, { weight, because }]),
	);
}

/**
 * Adds up how much each genre, mood and author counts in the taste sources.
 * A book's main genre counts fully and its other genres less.
 */
export function buildTasteProfile(
	sources: readonly TasteSource[],
): TasteProfile {
	const genres = new Map<string, Signal & { best: number }>();
	const moods = new Map<string, Signal & { best: number }>();
	const authors = new Map<string, Signal & { best: number }>();

	for (const source of sources) {
		const { title, weight } = source;

		source.genres.forEach((genre, rank) => {
			const factor = rank === 0 ? 1 : SECONDARY_GENRE_FACTOR;
			add(genres, normalizeKey(genre), { weight: weight * factor, title });
		});
		for (const mood of new Set(source.moods.map(normalizeKey))) {
			add(moods, mood, { weight, title });
		}
		for (const author of source.authors) {
			add(authors, author, { weight, title });
		}
	}

	return {
		sources,
		genres: toSignals(genres),
		moods: toSignals(moods),
		authors: toSignals(authors),
	};
}

export function isProfileEmpty(profile: TasteProfile) {
	return (
		profile.genres.size === 0 &&
		profile.moods.size === 0 &&
		profile.authors.size === 0
	);
}

/** The tags with the most weight, heaviest first. */
export function topTags(signals: ReadonlyMap<string, Signal>, count: number) {
	return [...signals]
		.sort((a, b) => b[1].weight - a[1].weight || a[0].localeCompare(b[0]))
		.slice(0, count)
		.map(([tag]) => tag);
}
