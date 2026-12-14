// Obvious spelling variants only; everything else is kept as given.
const GENRE_ALIASES: Record<string, string> = {
	"science fiction": "Science Fiction",
	"science-fiction": "Science Fiction",
	"sci-fi": "Science Fiction",
	scifi: "Science Fiction",
	"fantasy fiction": "Fantasy",
	dystopia: "Dystopian",
	litrpg: "LitRPG",
	"litrpg (literary role-playing game)": "LitRPG",
};

/**
 * Trims, maps aliases and drops case-insensitive duplicates, keeping the
 * order (the first genre is the book's main genre).
 */
export function normalizeGenres(genres: readonly string[] | undefined) {
	const seen = new Set<string>();
	const result: string[] = [];

	for (const raw of genres ?? []) {
		const trimmed = raw.trim();
		if (!trimmed) continue;

		const genre = GENRE_ALIASES[trimmed.toLowerCase()] ?? trimmed;
		const key = genre.toLowerCase();
		if (seen.has(key)) continue;

		seen.add(key);
		result.push(genre);
	}

	return result;
}
