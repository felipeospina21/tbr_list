// Obvious variants only; add entries here as odd moods show up.
const MOOD_ALIASES: Record<string, string> = {};

/**
 * Moods are stored lowercase (the UI capitalizes them). Trims, maps aliases
 * and drops duplicates, keeping the order.
 */
export function normalizeMoods(moods: readonly string[] | undefined) {
	const result = new Set<string>();

	for (const raw of moods ?? []) {
		const mood = raw.trim().toLowerCase();
		if (mood) result.add(MOOD_ALIASES[mood] ?? mood);
	}

	return [...result];
}
