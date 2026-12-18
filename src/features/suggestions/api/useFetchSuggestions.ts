"use client";

import { useQuery } from "@tanstack/react-query";
import type { FetchSuggestions } from "@/app/api/suggestions/route";
import { apiFetch } from "@/lib/api/apiFetch";

export const SUGGESTIONS_QUERY_KEY = ["suggestions"] as const;

export function useFetchSuggestions() {
	return useQuery({
		queryKey: SUGGESTIONS_QUERY_KEY,
		queryFn: () => apiFetch<FetchSuggestions>("/api/suggestions"),
		// Building them takes a few Hardcover searches, and they change slowly.
		staleTime: 1000 * 60 * 60 * 24,
	});
}
