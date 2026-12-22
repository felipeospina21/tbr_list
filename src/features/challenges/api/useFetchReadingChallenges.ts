"use client";

import { useQuery } from "@tanstack/react-query";
import type { FetchReadingChallenges } from "@/app/api/reading-challenges/route";
import { READING_LIST_QUERY_KEY } from "@/features/readingList/api/readingListQueryKeys";
import { apiFetch } from "@/lib/api/apiFetch";

// Under the reading-list key, so finishing a book refreshes progress too.
export const READING_CHALLENGES_QUERY_KEY = [
	...READING_LIST_QUERY_KEY,
	"challenges",
] as const;

export function useFetchReadingChallenges() {
	return useQuery({
		queryKey: READING_CHALLENGES_QUERY_KEY,
		queryFn: () => apiFetch<FetchReadingChallenges>("/api/reading-challenges"),
		refetchOnWindowFocus: false,
		throwOnError: true,
	});
}
