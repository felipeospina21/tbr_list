import { SeriesBook } from "../types/series.types";

export type HardcoverBookSeriesRow = {
	position?: number | null;
	book?: {
		id?: number;
		title?: string | null;
		release_year?: number | null;
		rating?: number | string | null;
		ratings_count?: number | null;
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

// Hardcover reports 0 or null for unrated books; `rating` is a Postgres
// numeric, so coerce in case it arrives as a string.
function positiveOrNull(value: number | string | null | undefined) {
	const number = Number(value);
	return Number.isFinite(number) && number > 0 ? number : null;
}

// Novellas this much less read than the series' top book are stray
// translations or editions, not stories people actually look for.
const MIN_NOVELLA_READER_SHARE = 0.01;
// Split volumes and audio adaptations: "Part 2", "(3 of 5)", "Endymion 1".
const VOLUME_TITLE = /\bpart \d|\(\d+ of \d+\)|\bdramatized\b|\s\d+$/i;

function normalizeTitle(value: string) {
	return value
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, " ")
		.trim();
}

type Candidate = {
	row: HardcoverBookSeriesRow;
	inLanguage: boolean;
	users: number;
};

/**
 * Hardcover lists every edition-like book per position: translations,
 * omnibus editions, split volumes and novellas (fractional positions, e.g.
 * 2.5). Keep one book per position, preferring the one most Hardcover users
 * have, and mark novellas so the UI can tell them apart.
 *
 * When the query asked for a language, `editions` holds the most-read
 * edition in that language. Translations are sometimes separate books, so
 * a book with such an edition beats a more-read book without one, and the
 * edition's title and cover win.
 */
export function selectSeriesBooks(
	rows: readonly HardcoverBookSeriesRow[],
): SeriesBook[] {
	const best = new Map<number, Candidate>();

	for (const row of rows) {
		const position = row.position;
		const book = row.book;

		if (
			typeof position !== "number" ||
			position < 0 ||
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

	const isMain = (position: number) =>
		Number.isInteger(position) && position >= 1;
	const mains = [...best.entries()].filter(([position]) => isMain(position));
	const topReaders = Math.max(0, ...mains.map(([, { users }]) => users));
	const mainTitles = mains.flatMap(([, { row }]) =>
		[row.book?.title, row.book?.editions?.[0]?.title]
			.filter((title): title is string => !!title?.trim())
			.map(normalizeTitle),
	);

	const isRealNovella = ({ row, users }: Candidate) => {
		const titles = [row.book?.title, row.book?.editions?.[0]?.title].filter(
			(title): title is string => !!title?.trim(),
		);
		return (
			users >= topReaders * MIN_NOVELLA_READER_SHARE &&
			!titles.some((title) => VOLUME_TITLE.test(title.trim())) &&
			!titles.some((title) =>
				mainTitles.some((main) => normalizeTitle(title).startsWith(main)),
			)
		);
	};

	return [...best.entries()]
		.filter(
			([position, candidate]) => isMain(position) || isRealNovella(candidate),
		)
		.sort(([a], [b]) => a - b)
		.map(([position, { row }]) => {
			const book = row.book!;
			const edition = book.editions?.[0];
			return {
				hardcoverBookId: book.id!,
				position,
				isNovella: !isMain(position),
				title: edition?.title?.trim() || book.title!.trim(),
				author: book.contributions?.[0]?.author?.name?.trim() ?? "",
				cover: edition?.image?.url?.trim() || book.image?.url?.trim() || null,
				releaseYear: book.release_year ?? null,
				rating: positiveOrNull(book.rating),
				ratingCount: positiveOrNull(book.ratings_count),
			};
		});
}
