import type { ReadingListType } from "@/features/readingList/types";

/** A book in the reader's lists, as far as taste goes. */
export type LibraryRow = {
	id: string;
	title: string;
	author: string;
	seriesName: string | null;
	list: ReadingListType;
	/** Order in its list. */
	position: number;
	finishedAt: Date | null;
	genres: string[];
	moods: string[];
};

/** A book that shapes the taste profile, with how much it counts. */
export type TasteSource = {
	title: string;
	/** Finished by the reader, as opposed to being read or waiting in the TBR. */
	finished: boolean;
	genres: readonly string[];
	moods: readonly string[];
	authors: readonly string[];
	weight: number;
};

export type Signal = {
	weight: number;
	/** Title of the book that adds most to this signal. */
	because: string;
};

export type TasteProfile = {
	/** The books the profile was built from. */
	sources: readonly TasteSource[];
	genres: Map<string, Signal>;
	moods: Map<string, Signal>;
	authors: Map<string, Signal>;
};

/** A book found on Hardcover that could be suggested. */
export type Candidate = {
	id: string;
	title: string;
	/** Other titles of the book, e.g. translations. */
	alternativeTitles: string[];
	authors: string[];
	genres: string[];
	moods: string[];
	rating: number | null;
	ratingsCount: number;
	cover: string | null;
	pages: number | null;
	releaseYear: number | null;
	seriesName: string | null;
	seriesPosition: number | null;
	isCompilation: boolean;
};

export type SuggestionKind = "author" | "discovery";

export type Suggestion = {
	id: string;
	kind: SuggestionKind;
	title: string;
	author: string;
	cover: string | null;
	pages: number | null;
	releaseYear: number | null;
	seriesName: string | null;
	reason: string;
};
