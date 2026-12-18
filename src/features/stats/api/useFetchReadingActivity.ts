"use client";

import { useQuery } from "@tanstack/react-query";
import type { FetchReadingActivity } from "@/app/api/reading-activity/route";
import { READING_LIST_QUERY_KEY } from "@/features/readingList/api/readingListQueryKeys";
import { apiFetch } from "@/lib/api/apiFetch";

// Under the reading-list key, so anything that refreshes the lists refreshes this too.
export const READING_ACTIVITY_QUERY_KEY = [
	...READING_LIST_QUERY_KEY,
	"activity",
] as const;

export function useFetchReadingActivity() {
	return useQuery({
		queryKey: READING_ACTIVITY_QUERY_KEY,
		queryFn: () => apiFetch<FetchReadingActivity>("/api/reading-activity"),
		refetchOnWindowFocus: false,
		throwOnError: true,
	});
}
