export type SeriesBook = {
	hardcoverBookId: number;
	position: number;
	title: string;
	author: string;
	cover: string | null;
	releaseYear: number | null;
};

export type Series = {
	id: number;
	name: string;
	books: SeriesBook[];
};
