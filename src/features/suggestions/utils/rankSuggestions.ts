import {
	AUTHOR_SCORE,
	GENRE_SCORE,
	MAX_PER_AUTHOR,
	MAX_PER_SERIES,
	MIN_RATINGS_COUNT,
	MOOD_SCORE,
	QUALITY_SCORE,
	SUGGESTION_COUNT,
} from "../constants";
import type {
	Candidate,
	Signal,
	Suggestion,
	TasteProfile,
} from "../types/suggestions.types";
import { normalizeKey } from "./normalizeKey";

/**
 * Every way a book in a list might be titled: "La voz / The Blade Itself"
 * and "Title: Subtitle" also count as each of their parts.
 */
export function titleKeys(title: string) {
	return [title, ...title.split(/\s\/\s|:/)]
		.map(normalizeKey)
		.filter((key) => key.length > 0);
}

export type OwnedBooks = {
	/** Normalized titles of every book in any list (authors are spelled too
	 * differently across sources to compare). */
	titles: ReadonlySet<string>;
	/** Normalized names of the series the reader has started or owns. */
	series: ReadonlySet<string>;
};

function maxWeight(signals: ReadonlyMap<string, Signal>) {
	return Math.max(0, ...[...signals.values()].map((signal) => signal.weight));
}

type Match = { score: number; tags: string[]; because: string };

/** Share of the heaviest signal that the candidate's tags reach, 0 to 1. */
function matchTags(
	tags: readonly string[],
	signals: ReadonlyMap<string, Signal>,
): Match {
	const max = maxWeight(signals);
	const matched = tags
		.map((tag) => ({ tag, signal: signals.get(normalizeKey(tag)) }))
		.filter((entry) => entry.signal !== undefined) as {
		tag: string;
		signal: Signal;
	}[];

	if (max === 0 || matched.length === 0) {
		return { score: 0, tags: [], because: "" };
	}

	// The two best matches count, so a few shared tags are enough.
	const best = matched
		.map((entry) => entry.signal.weight / max)
		.sort((a, b) => b - a)
		.slice(0, 2);
	const top = matched.reduce((a, b) =>
		b.signal.weight > a.signal.weight ? b : a,
	);

	return {
		score: best.reduce((sum, value) => sum + value, 0) / 2,
		tags: matched.map((entry) => entry.tag),
		because: top.signal.because,
	};
}

function qualityOf(candidate: Candidate) {
	if (!candidate.rating || candidate.ratingsCount <= 0) return 0;
	const confidence = Math.min(1, Math.log10(candidate.ratingsCount) / 3);
	return (candidate.rating / 5) * confidence;
}

/**
 * The book in the profile that shares the most genres and moods with the
 * candidate, so the reason names a book that is really alike.
 */
function closestSource(
	candidate: Candidate,
	profile: TasteProfile,
	fallback: string,
) {
	const genres = new Set(candidate.genres.map(normalizeKey));
	const moods = new Set(candidate.moods.map(normalizeKey));

	let best = { title: fallback, score: 0 };
	for (const source of profile.sources) {
		const shared =
			source.genres.filter((genre) => genres.has(normalizeKey(genre))).length +
			source.moods.filter((mood) => moods.has(normalizeKey(mood))).length;
		const score = shared * source.weight;
		if (score > best.score) best = { title: source.title, score };
	}

	return best.title;
}

function describe(
	candidate: Candidate,
	profile: TasteProfile,
	parts: { author: Match; mood: Match; genre: Match },
	scores: { author: number; mood: number; genre: number },
) {
	const strongest = (
		Object.entries(scores) as [keyof typeof scores, number][]
	).sort((a, b) => b[1] - a[1])[0]?.[0];

	// A shared author is the easiest reason to understand.
	if (parts.author.score > 0) {
		return `Same author as ${parts.author.because}`;
	}
	if (strongest === "mood") {
		return `${parts.mood.tags.slice(0, 2).join(", ").toLowerCase()} like ${closestSource(candidate, profile, parts.mood.because)}`;
	}
	return `${(parts.genre.tags[0] ?? candidate.genres[0] ?? "").toLowerCase()} like ${closestSource(candidate, profile, parts.genre.because)}`;
}

/**
 * Scores the candidates against the taste profile and returns the best ones.
 * Books already in a list, compilations, thinly rated books and later
 * volumes of series the reader has not started are dropped.
 */
export function rankSuggestions(
	candidates: readonly Candidate[],
	profile: TasteProfile,
	owned: OwnedBooks,
	limit = SUGGESTION_COUNT,
): Suggestion[] {
	const seen = new Set<string>();
	const ranked: { suggestion: Suggestion; score: number }[] = [];

	for (const candidate of candidates) {
		const author = candidate.authors.join(", ");
		const key = normalizeKey(candidate.title);

		const seriesKey = candidate.seriesName
			? normalizeKey(candidate.seriesName)
			: null;
		// Series the reader is in are covered by the next-in-series prompt.
		const isKnownSeries = seriesKey !== null && owned.series.has(seriesKey);
		const isLaterVolume =
			candidate.seriesPosition !== null && candidate.seriesPosition > 1;
		const isOwned = [candidate.title, ...candidate.alternativeTitles].some(
			(title) => titleKeys(title).some((k) => owned.titles.has(k)),
		);

		if (
			seen.has(key) ||
			isOwned ||
			isKnownSeries ||
			candidate.isCompilation ||
			candidate.ratingsCount < MIN_RATINGS_COUNT ||
			isLaterVolume
		) {
			continue;
		}
		seen.add(key);

		const authorMatch = matchTags(
			candidate.authors.map(normalizeKey),
			profile.authors,
		);
		const moodMatch = matchTags(candidate.moods, profile.moods);
		const genreMatch = matchTags(candidate.genres, profile.genres);

		const scores = {
			author: authorMatch.score * AUTHOR_SCORE,
			mood: moodMatch.score * MOOD_SCORE,
			genre: genreMatch.score * GENRE_SCORE,
		};
		const taste = scores.author + scores.mood + scores.genre;

		// Quality only ranks books that fit; it never makes one fit.
		if (taste === 0) continue;

		ranked.push({
			score: taste + qualityOf(candidate) * QUALITY_SCORE,
			suggestion: {
				id: candidate.id,
				title: candidate.title,
				author,
				cover: candidate.cover,
				pages: candidate.pages,
				releaseYear: candidate.releaseYear,
				seriesName: candidate.seriesName,
				reason: describe(
					candidate,
					profile,
					{ author: authorMatch, mood: moodMatch, genre: genreMatch },
					scores,
				),
			},
		});
	}

	return limitRepeats(
		ranked.sort((a, b) => b.score - a.score).map((entry) => entry.suggestion),
	).slice(0, limit);
}

/** Keeps the order but drops books past the per-author and per-series caps. */
function limitRepeats(suggestions: readonly Suggestion[]) {
	const authors = new Map<string, number>();
	const series = new Map<string, number>();

	return suggestions.filter((suggestion) => {
		const authorKey = normalizeKey(suggestion.author);
		const seriesKey = suggestion.seriesName
			? normalizeKey(suggestion.seriesName)
			: null;

		if ((authors.get(authorKey) ?? 0) >= MAX_PER_AUTHOR) return false;
		if (seriesKey && (series.get(seriesKey) ?? 0) >= MAX_PER_SERIES) {
			return false;
		}

		authors.set(authorKey, (authors.get(authorKey) ?? 0) + 1);
		if (seriesKey) series.set(seriesKey, (series.get(seriesKey) ?? 0) + 1);
		return true;
	});
}
