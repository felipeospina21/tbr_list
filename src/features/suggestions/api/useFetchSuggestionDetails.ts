"use client";

import { useQuery } from "@tanstack/react-query";
import { searchBooks } from "@/features/readingList/api/useBookSearchData";
import { pickSeriesBookMatch } from "@/features/series/server/pickSeriesBookMatch";
import type { Suggestion } from "../types/suggestions.types";

/** Looks up the full book record for a suggestion, like a manual search. */
export function useFetchSuggestionDetails(suggestion: Suggestion | null) {
	return useQuery({
		queryKey: ["suggestion-details", suggestion?.id] as const,
		enabled: suggestion !== null,
		retry: false,
		staleTime: Number.POSITIVE_INFINITY,
		queryFn: async () => {
			if (!suggestion) return null;
			const { results } = await searchBooks(
				`${suggestion.title} ${suggestion.author}`.trim(),
			);
			return pickSeriesBookMatch(results, suggestion);
		},
	});
}
