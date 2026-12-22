"use client";

import { useMemo } from "react";
import { useFetchLibraryStats } from "../../stats/api/useFetchLibraryStats";
import { useFetchReadingActivity } from "../../stats/api/useFetchReadingActivity";
import { joinFinishedBooks } from "../../stats/utils/readingActivity";
import { buildYearReview } from "../utils/buildYearReview";

/** The review for a year, or null while the library is loading. */
export function useYearReview(year: number) {
	const { lists } = useFetchLibraryStats();
	const activity = useFetchReadingActivity().data;

	return useMemo(
		() =>
			lists && activity
				? buildYearReview(joinFinishedBooks(lists.finished, activity), year)
				: null,
		[lists, activity, year],
	);
}
