"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/apiFetch";
import { Series } from "../types/series.types";

// Bump when the shape or filtering of Series changes: results are cached
// for a day and persisted, so old lists would otherwise keep showing.
const SERIES_CACHE_VERSION = 3;

export function getSeriesQueryKey(seriesId: number, language: string | null) {
	return ["series", SERIES_CACHE_VERSION, seriesId, language] as const;
}

/** Google gives codes like "es" or "pt-BR"; Hardcover matches on ISO 639-1. */
export function toSeriesLanguage(language: string | null | undefined) {
	// Only accept real codes; a name like "Spanish" must not become "sp".
	const match = language?.match(/^([a-z]{2})(?:-[A-Za-z]+)?$/i);
	return match ? match[1].toLowerCase() : null;
}

export function useFetchSeries(
	seriesId: number | null,
	language: string | null,
) {
	return useQuery({
		queryKey: getSeriesQueryKey(seriesId ?? 0, language),
		queryFn: () =>
			apiFetch<Series>(
				`/api/series/${seriesId}${language ? `?lang=${language}` : ""}`,
			),
		enabled: seriesId !== null,
		// Series rarely change; avoid re-hitting Hardcover's rate limit.
		staleTime: 1000 * 60 * 60 * 24,
		retry: false,
	});
}
