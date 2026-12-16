export type BookSource = "google-books" | "hardcover" | "open-library";

export type Book = {
	id: string;
	source: BookSource;
	sourceBookId: string;
	isbn10: string | null;
	isbn13: string | null;
	title: string;
	subtitle: string | null;
	author: string;
	pages: number | null;
	language: string | null;
	publishedYear: number | null;
	publishedDate: string | null;
	publisher: string | null;
	averageRating: number | null;
	ratingsCount: number | null;
	description: string;
	cover: string;
	accent: string;
	seriesName: string | null;
	seriesPosition: number | null;
	seriesCount: number | null;
	/** Hardcover series ID, used to list the other books in the series. */
	seriesId: number | null;
	genres: string[];
};

export function normalizeIsbn(isbn: string) {
	return isbn.replace(/[-\s]/g, "").trim();
}

export function buildIsbnIdentifier(version: "10" | "13", isbn: string) {
	return `isbn:${version}:${normalizeIsbn(isbn)}`;
}

export function buildBookIdentityKey(
	book: Pick<Book, "source" | "sourceBookId" | "isbn10" | "isbn13">,
) {
	if (book.isbn13) {
		return buildIsbnIdentifier("13", book.isbn13);
	}

	if (book.isbn10) {
		return buildIsbnIdentifier("10", book.isbn10);
	}

	return buildSourceIdentifier(book.source, book.sourceBookId);
}

export function buildSourceIdentifier(
	source: Book["source"],
	sourceBookId: string,
) {
	return `source:${source}:${sourceBookId}`;
}

export function normalizeSubjects(subjects: readonly string[] | undefined) {
	return [
		...new Set(
			(subjects ?? []).map((subject) => subject.trim()).filter(Boolean),
		),
	];
}

export function getBookSeriesString(
	name: string | null,
	position: number | null,
	count: number | null,
) {
	if (name && (position === null || count === null)) {
		return name;
	}

	if (!name) {
		return null;
	}
	return `${name} ( ${position} of ${count} )`;
}

export function getPublisherString(name: string | null, year: number | null) {
	if (name && year) {
		return `${name.toLowerCase()} - ${year}`;
	}
	if (name && year === null) {
		return name;
	}

	if (name === null && year) {
		return year;
	}

	return "";
}

export function getRatingString(rating: number | null, count: number | null) {
	if (rating && count) {
		return `${rating.toFixed(1)} (${count})`;
	}

	if (rating) {
		return rating.toFixed(1);
	}

	return "";
}

/** Google descriptions can contain HTML; turn them into plain text. */
export function htmlToText(html: string) {
	return html
		.replace(/<(br|\/p|\/li|\/div)\s*\/?>/gi, "\n")
		.replace(/<[^>]*>/g, "")
		.replace(/&nbsp;/g, " ")
		.replace(/&lt;/g, "<")
		.replace(/&gt;/g, ">")
		.replace(/&quot;/g, '"')
		.replace(/&#0?39;/g, "'")
		.replace(/&amp;/g, "&")
		.replace(/\n{3,}/g, "\n\n")
		.trim();
}
