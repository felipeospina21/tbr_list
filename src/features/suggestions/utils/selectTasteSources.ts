import {
	READING_WEIGHT,
	RECENCY_DECAY,
	RECENT_FINISHED_WINDOW,
	TBR_WEIGHT,
	TBR_WINDOW,
} from "../constants";
import type { LibraryRow, TasteSource } from "../types/suggestions.types";
import { splitAuthors } from "./normalizeKey";

function toSource(row: LibraryRow, weight: number): TasteSource {
	return {
		title: row.title,
		finished: row.list === "finished",
		genres: row.genres,
		moods: row.moods,
		authors: splitAuthors(row.author),
		weight,
	};
}

/**
 * Picks the books that describe the reader's taste: the latest finished
 * books (newest count most), what is being read, and the top of the TBR.
 * Books that were dropped say nothing about taste and are left out.
 */
export function selectTasteSources(rows: readonly LibraryRow[]): TasteSource[] {
	// Finished books without a date go last, in list order.
	const finished = rows
		.filter((row) => row.list === "finished")
		.sort(
			(a, b) =>
				(b.finishedAt?.getTime() ?? Number.NEGATIVE_INFINITY) -
					(a.finishedAt?.getTime() ?? Number.NEGATIVE_INFINITY) ||
				b.position - a.position,
		)
		.slice(0, RECENT_FINISHED_WINDOW);

	const reading = rows.filter((row) => row.list === "reading");

	const toBeRead = rows
		.filter((row) => row.list === "to_be_read")
		.sort((a, b) => a.position - b.position)
		.slice(0, TBR_WINDOW);

	return [
		...finished.map((row, i) => toSource(row, RECENCY_DECAY ** i)),
		...reading.map((row) => toSource(row, READING_WEIGHT)),
		...toBeRead.map((row) => toSource(row, TBR_WEIGHT)),
	];
}
