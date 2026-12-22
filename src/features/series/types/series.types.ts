export type SeriesBook = {
	hardcoverBookId: number;
	position: number;
	/** Fractional position (e.g. 2.5): a novella or short story between main books. */
	isNovella: boolean;
	title: string;
	author: string;
	cover: string | null;
	releaseYear: number | null;
	rating: number | null;
	ratingCount: number | null;
};

export type Series = {
	id: number;
	name: string;
	books: SeriesBook[];
};
