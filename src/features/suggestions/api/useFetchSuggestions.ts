"use client";

import { useQuery } from "@tanstack/react-query";
import type { FetchSuggestions } from "@/app/api/suggestions/route";
import { apiFetch } from "@/lib/api/apiFetch";

// Bump when the shape of a suggestion changes: results are cached for a day
// and persisted, so old ones would otherwise keep showing (or, missing a
// field the UI needs, show nothing at all).
const SUGGESTIONS_CACHE_VERSION = 2;

export const SUGGESTIONS_QUERY_KEY = [
	"suggestions",
	SUGGESTIONS_CACHE_VERSION,
] as const;

export function useFetchSuggestions() {
	return useQuery({
		queryKey: SUGGESTIONS_QUERY_KEY,
		queryFn: () => apiFetch<FetchSuggestions>("/api/suggestions"),
		// Building them takes a few Hardcover searches, and they change slowly.
		// An empty list is checked again soon, so a bad moment is not kept for a day.
		staleTime: (query) =>
			query.state.data?.length ? 1000 * 60 * 60 * 24 : 1000 * 60,
	});
}
