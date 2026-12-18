"use client";

import { useFetchReadingList } from "@/features/readingList/api/useFetchReadingList";
import { type BooksByList, buildLibraryStats } from "../utils/libraryStats";

/** Stats are derived from the four reading lists, which are cached by the library. */
export function useFetchLibraryStats() {
	const toBeRead = useFetchReadingList("to_be_read");
	const reading = useFetchReadingList("reading");
	const finished = useFetchReadingList("finished");
	const didNotFinish = useFetchReadingList("did_not_finish");

	const queries = [toBeRead, reading, finished, didNotFinish];

	if (queries.some((query) => query.isPending)) {
		return { lists: null, stats: null };
	}

	const lists: BooksByList = {
		to_be_read: toBeRead.data?.items.books ?? [],
		reading: reading.data?.items.books ?? [],
		finished: finished.data?.items.books ?? [],
		did_not_finish: didNotFinish.data?.items.books ?? [],
	};

	return { lists, stats: buildLibraryStats(lists) };
}
