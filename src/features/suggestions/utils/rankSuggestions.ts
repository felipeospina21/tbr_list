import {
	AUTHOR_SCORE,
	GENRE_SCORE,
	MAX_PER_AUTHOR,
	MAX_PER_SERIES,
	MIN_RATINGS_COUNT,
	MOOD_SCORE,
	QUALITY_SCORE,
	SLOT_PATTERN,
	SUGGESTION_COUNT,
} from "../constants";
import type {
	Candidate,
	Signal,
	Suggestion,
	SuggestionKind,
	TasteProfile,
} from "../types/suggestions.types";
import { arrangeSuggestions } from "./arrangeSuggestions";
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

/**
 * Share of the heaviest signal that the candidate's tags reach, 0 to 1. The
 * `depth` best matches are averaged; a book has one author, so authors use 1.
 */
function matchTags(
	tags: readonly string[],
	signals: ReadonlyMap<string, Signal>,
	depth = 2,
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

	// The best matches count, so a few shared tags are enough.
	const best = matched
		.map((entry) => entry.signal.weight / max)
		.sort((a, b) => b - a)
		.slice(0, depth);
	const top = matched.reduce((a, b) =>
		b.signal.weight > a.signal.weight ? b : a,
	);

	return {
		score: best.reduce((sum, value) => sum + value, 0) / depth,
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
	kind: SuggestionKind,
	candidate: Candidate,
	profile: TasteProfile,
	parts: { author: Match; mood: Match; genre: Match },
	scores: { mood: number; genre: number },
) {
	const strongest = scores.mood >= scores.genre ? "mood" : "genre";

	if (kind === "author") {
		return `Same author as ${parts.author.because}`;
	}
	if (strongest === "mood") {
		return `${parts.mood.tags.slice(0, 2).join(", ").toLowerCase()} like ${closestSource(candidate, profile, parts.mood.because)}`;
	}
	return `${(parts.genre.tags[0] ?? candidate.genres[0] ?? "").toLowerCase()} like ${closestSource(candidate, profile, parts.genre.because)}`;
}

type Evaluated = {
	candidate: Candidate;
	author: Match;
	mood: Match;
	genre: Match;
	quality: number;
};

/** Authors of the recent finished books: "new to you" avoids them. */
function recentAuthors(profile: TasteProfile) {
	return new Set(
		profile.sources
			.filter((source) => source.finished)
			.flatMap((source) => source.authors),
	);
}

/**
 * Picks suggestions of two kinds from the candidates that fit the reader:
 *
 * - "author": more from an author the reader likes, the favourite authors
 *   first. Author counts here, along with mood, genre and rating.
 * - "discovery": books by authors the reader has not finished recently,
 *   ranked by mood, genre and rating only.
 *
 * Books already in a list, compilations, thinly rated books, later volumes of
 * series the reader has not started and series the reader is in are dropped.
 * One suggestion per author and per series. The result follows the slot
 * pattern (see `SLOT_PATTERN`).
 */
export function rankSuggestions(
	candidates: readonly Candidate[],
	profile: TasteProfile,
	owned: OwnedBooks,
	limit = SUGGESTION_COUNT,
): Suggestion[] {
	const seen = new Set<string>();
	const eligible: Evaluated[] = [];

	for (const candidate of candidates) {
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

		eligible.push({
			candidate,
			author: matchTags(
				candidate.authors.map(normalizeKey),
				profile.authors,
				1,
			),
			mood: matchTags(candidate.moods, profile.moods),
			genre: matchTags(candidate.genres, profile.genres),
			quality: qualityOf(candidate),
		});
	}

	const taste = (item: Evaluated) =>
		item.mood.score * MOOD_SCORE + item.genre.score * GENRE_SCORE;

	const recent = recentAuthors(profile);
	const isRecentAuthor = (item: Evaluated) =>
		item.candidate.authors.some((name) => recent.has(normalizeKey(name)));

	// Quality only ranks books that fit; it never makes one fit.
	const authorPool = eligible
		.filter((item) => item.author.score > 0)
		.map((item) => ({
			item,
			score:
				item.author.score * AUTHOR_SCORE +
				taste(item) +
				item.quality * QUALITY_SCORE,
		}));
	const discoveryPool = eligible
		.filter((item) => !isRecentAuthor(item) && taste(item) > 0)
		.map((item) => ({
			item,
			score: taste(item) + item.quality * QUALITY_SCORE,
		}));

	const authorSlots = Math.round(
		(limit * SLOT_PATTERN.filter((kind) => kind === "author").length) /
			SLOT_PATTERN.length,
	);

	const authorsUsed = new Map<string, number>();
	const seriesUsed = new Map<string, number>();
	const idsUsed = new Set<string>();
	const picked: Suggestion[] = [];

	const take = (
		kind: SuggestionKind,
		pool: { item: Evaluated; score: number }[],
		count: number,
	) => {
		let taken = 0;

		for (const { item } of [...pool].sort((a, b) => b.score - a.score)) {
			if (taken >= count) break;

			const { candidate } = item;
			const authorKey = normalizeKey(candidate.authors.join(", "));
			const seriesKey = candidate.seriesName
				? normalizeKey(candidate.seriesName)
				: null;

			if (
				idsUsed.has(candidate.id) ||
				(authorsUsed.get(authorKey) ?? 0) >= MAX_PER_AUTHOR ||
				(seriesKey && (seriesUsed.get(seriesKey) ?? 0) >= MAX_PER_SERIES)
			) {
				continue;
			}

			idsUsed.add(candidate.id);
			authorsUsed.set(authorKey, (authorsUsed.get(authorKey) ?? 0) + 1);
			if (seriesKey)
				seriesUsed.set(seriesKey, (seriesUsed.get(seriesKey) ?? 0) + 1);
			taken += 1;

			picked.push({
				id: candidate.id,
				kind,
				title: candidate.title,
				author: candidate.authors.join(", "),
				cover: candidate.cover,
				pages: candidate.pages,
				releaseYear: candidate.releaseYear,
				seriesName: candidate.seriesName,
				reason: describe(
					kind,
					candidate,
					profile,
					{ author: item.author, mood: item.mood, genre: item.genre },
					{
						mood: item.mood.score * MOOD_SCORE,
						genre: item.genre.score * GENRE_SCORE,
					},
				),
			});
		}
	};

	take("author", authorPool, authorSlots);
	// Discoveries also fill author slots nobody could take, and the other way.
	take("discovery", discoveryPool, limit - picked.length);
	take("author", authorPool, limit - picked.length);

	return arrangeSuggestions(picked, limit);
}
