function normalizeText(value: string) {
	return value
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, " ")
		.trim();
}

/** Lowercase title and author without accents or punctuation. */
export function titleAuthorKey(title: string, author: string) {
	return `${normalizeText(title)}|${normalizeText(author)}`;
}

/** Keys a book can be recognised by: canonical id, ISBNs, title + author. */
export function bookMatchKeys(book: {
	id?: string | null;
	isbn10?: string | null;
	isbn13?: string | null;
	title: string;
	author: string;
}) {
	const keys = [titleAuthorKey(book.title, book.author)];
	if (book.id) keys.push(`id:${book.id}`);
	for (const isbn of [book.isbn10, book.isbn13]) {
		if (isbn) keys.push(`isbn:${isbn.replace(/[-\s]/g, "").toLowerCase()}`);
	}
	return keys;
}
