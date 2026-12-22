"use client";
import { useMemo } from "react";
import { useFetchSeries } from "@/features/series/api/useFetchSeries";
import type { BooksByList } from "@/features/stats/utils/libraryStats";
import { buildSeriesProgress } from "@/features/stats/utils/seriesProgress";
import {
	findSeriesLanguage,
	libraryBooks,
	listMainBooks,
	missingBooks,
	parseSeriesId,
	type SeriesChallengeBook,
	unfinishedBooks,
} from "../utils/seriesChallengeBooks";

const ALL_SERIES = 1_000;

export type SeriesChallengeOptions = {
	/** `library` means the full series is unavailable (no id or fetch error). */
	status: "idle" | "loading" | "ready" | "library";
	/** True when the library fallback is due to a failed fetch. */
	failed: boolean;
	seriesId: number | null;
	seriesName: string;
	language: string | null;
	/** Unfinished books that can be picked as the next book. */
	candidates: SeriesChallengeBook[];
	/** Main books not in any list, for the whole-series goal. */
	missing: SeriesChallengeBook[];
};

export function useSeriesChallengeOptions(
	lists: BooksByList | null,
	seriesName: string,
): SeriesChallengeOptions {
	const entry = useMemo(
		() =>
			lists && seriesName
				? buildSeriesProgress(lists, ALL_SERIES).find(
						(item) => item.name === seriesName,
					)
				: undefined,
		[lists, seriesName],
	);
	const seriesId = entry ? parseSeriesId(entry.key) : null;
	const language = lists ? findSeriesLanguage(lists, seriesId) : null;
	const query = useFetchSeries(seriesId, language);

	return useMemo(() => {
		const base = { seriesId, seriesName, language, missing: [] };
		if (!lists || !entry) {
			return { ...base, status: "idle", failed: false, candidates: [] };
		}
		if (seriesId !== null && query.isPending) {
			return { ...base, status: "loading", failed: false, candidates: [] };
		}
		if (seriesId !== null && query.data) {
			const main = listMainBooks(query.data.books, lists, seriesId);
			return {
				...base,
				status: "ready",
				failed: false,
				candidates: unfinishedBooks(main),
				missing: missingBooks(main),
			};
		}
		return {
			...base,
			status: "library",
			failed: query.isError,
			candidates: libraryBooks(entry),
		};
	}, [
		lists,
		entry,
		seriesId,
		seriesName,
		language,
		query.isPending,
		query.isError,
		query.data,
	]);
}
