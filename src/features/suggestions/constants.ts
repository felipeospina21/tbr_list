/** How many of the most recently finished books shape the taste profile. */
export const RECENT_FINISHED_WINDOW = 10;

/** How many TBR books (from the top of the list) count towards the profile. */
export const TBR_WINDOW = 10;

// Each older finished book counts this much less than the one after it.
export const RECENCY_DECAY = 0.85;

// Books still in the TBR or being read hint at taste, but count less than
// books that were finished.
export const READING_WEIGHT = 0.6;
export const TBR_WEIGHT = 0.4;

// A book's other genres count this much compared with its main genre.
export const SECONDARY_GENRE_FACTOR = 0.4;

// How much each signal adds to a candidate's score.
export const MOOD_SCORE = 3;
export const GENRE_SCORE = 2;
export const AUTHOR_SCORE = 2;
export const QUALITY_SCORE = 1;

/** Candidates with fewer ratings are too uncertain to suggest. */
export const MIN_RATINGS_COUNT = 50;

/** Suggestions returned by the API. The UI shows the first few. */
export const SUGGESTION_COUNT = 10;

/** Results asked from Hardcover for each query. */
export const CANDIDATES_PER_QUERY = 25;

/** Hardcover searches run for one refresh: kept low, it limits bursts. */
export const MAX_SEARCHES = 5;

/** At most this many suggestions from one author or one series, so the list
 * does not fill up with a single writer's books. */
export const MAX_PER_AUTHOR = 1;
export const MAX_PER_SERIES = 1;

/**
 * Kinds of suggestion, in the order they are shown. "author" is more from an
 * author the reader likes; "discovery" is a book by an author the reader has
 * not finished recently, picked by mood and genre. Every 5 suggestions have
 * 2 of the first kind and 3 of the second. The list repeats for more.
 */
export const SLOT_PATTERN = [
	"author",
	"discovery",
	"discovery",
	"author",
	"discovery",
] as const;

/** Pause between Hardcover searches, to stay under its rate limit. */
export const SEARCH_DELAY_MS = 400;

/** Suggestions shown on the search page. */
export const SEARCH_PAGE_SUGGESTIONS = 5;
