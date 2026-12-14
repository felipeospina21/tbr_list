import { SeriesBook } from "../types/series.types";

export type HardcoverBookSeriesRow = {
	position?: number | null;
	book?: {
		id?: number;
		title?: string | null;
		release_year?: number | null;
		compilation?: boolean | null;
		users_count?: number | null;
		image?: { url?: string | null } | null;
		editions?: Array<{
			title?: string | null;
			image?: { url?: string | null } | null;
		}> | null;
		contributions?: Array<{ author?: { name?: string | null } | null }> | null;
	} | null;
};

/**
 * Hardcover lists every edition-like book per position: translations,
 * omnibus editions and novellas (fractional positions). Keep one book per
 * whole-number position, preferring the one most Hardcover users have.
 * When the query asked for a language, `editions` holds the most-read
 * edition in that language. Translations are sometimes separate books, so
 * a book with such an edition beats a more-read book without one, and the
 * edition's title and cover win.
 */
export function selectSeriesBooks(
	rows: readonly HardcoverBookSeriesRow[],
): SeriesBook[] {
	const best = new Map<
		number,
		{ row: HardcoverBookSeriesRow; inLanguage: boolean; users: number }
	>();

	for (const row of rows) {
		const position = row.position;
		const book = row.book;

		if (
			typeof position !== "number" ||
			!Number.isInteger(position) ||
			position < 1 ||
			!book?.id ||
			!book.title?.trim() ||
			book.compilation
		) {
			continue;
		}

		const users = book.users_count ?? 0;
		const inLanguage = (book.editions?.length ?? 0) > 0;
		const current = best.get(position);

		if (
			!current ||
			(inLanguage && !current.inLanguage) ||
			(inLanguage === current.inLanguage && users > current.users)
		) {
			best.set(position, { row, inLanguage, users });
		}
	}

	return [...best.entries()]
		.sort(([a], [b]) => a - b)
		.map(([position, { row }]) => {
			const book = row.book!;
			const edition = book.editions?.[0];
			return {
				hardcoverBookId: book.id!,
				position,
				title: edition?.title?.trim() || book.title!.trim(),
				author: book.contributions?.[0]?.author?.name?.trim() ?? "",
				cover: edition?.image?.url?.trim() || book.image?.url?.trim() || null,
				releaseYear: book.release_year ?? null,
			};
		});
}
