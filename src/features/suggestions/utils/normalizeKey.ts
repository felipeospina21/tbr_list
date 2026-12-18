/** Lowercase, no accents or punctuation: "Dragón, El" and "dragon el" match. */
export function normalizeKey(value: string) {
	return value
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, " ")
		.trim();
}

/** "A, B" to ["a", "b"]. */
export function splitAuthors(author: string) {
	return author
		.split(/,|&|\band\b/i)
		.map(normalizeKey)
		.filter(Boolean);
}
