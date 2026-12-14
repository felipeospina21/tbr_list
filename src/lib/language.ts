// Very common function words; enough to tell Spanish from English prose.
const STOPWORDS: Record<string, ReadonlySet<string>> = {
	en: new Set(["the", "and", "of", "to", "is", "in", "his", "her", "that", "with", "a", "he", "she", "it", "was"]),
	es: new Set(["el", "la", "los", "las", "de", "que", "y", "en", "un", "una", "del", "su", "por", "con", "se"]),
};

export const DETECTABLE_LANGUAGES = Object.keys(STOPWORDS);

/**
 * Guesses whether `text` is written in `language` by comparing stopword
 * hits against the other supported languages. Returns null when the
 * language is not supported or the text is too short to tell.
 */
export function isTextInLanguage(text: string, language: string) {
	if (!STOPWORDS[language]) return null;

	const words = text.toLowerCase().match(/\p{L}+/gu) ?? [];
	if (words.length < 8) return null;

	const scores = Object.fromEntries(
		Object.entries(STOPWORDS).map(([code, stopwords]) => [
			code,
			words.filter((word) => stopwords.has(word)).length,
		]),
	);

	return Object.entries(scores).every(
		([code, score]) => code === language || scores[language] > score,
	);
}
