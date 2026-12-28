"use client";

import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { SEARCH_LIMIT, SEARCH_MAX_RESULTS } from "@/features/search/constants";
import { SearchBook } from "@/features/search/types/search.types";
import { apiFetch } from "@/lib/api/apiFetch";

const SEARCH_QUERY_KEY = "book-search";

export type BookSearchQueryData = {
	results: SearchBook[];
};

export async function searchBooks(query: string, start = 0) {
	const params = new URLSearchParams({ q: query, start: String(start) });
	return apiFetch<BookSearchQueryData>(`/api/book-search?${params}`);
}

/** Where the next page starts, or undefined when there is nothing more to load. */
export function getNextSearchStart(
	lastPage: BookSearchQueryData,
	pages: readonly BookSearchQueryData[],
) {
	const next = pages.length * SEARCH_LIMIT;
	const isFull = (lastPage.results?.length ?? 0) >= SEARCH_LIMIT;
	return isFull && next < SEARCH_MAX_RESULTS ? next : undefined;
}

/** Joins the pages, dropping books an earlier page already returned. */
export function flattenSearchPages(pages: readonly BookSearchQueryData[]) {
	const seen = new Set<string>();
	return pages
		.flatMap((page) => page.results ?? [])
		.filter((book) => {
			if (seen.has(book.sourceBookId)) return false;
			seen.add(book.sourceBookId);
			return true;
		});
}

/** Search results, loaded a page at a time. */
export function useBookSearchData(
	searchTerm: string,
	options: { enabled: boolean },
) {
	return useInfiniteQuery({
		queryKey: [SEARCH_QUERY_KEY, searchTerm] as const,
		placeholderData: keepPreviousData,
		retry: false,
		initialPageParam: 0,
		queryFn: ({ pageParam }) => searchBooks(searchTerm, pageParam),
		getNextPageParam: getNextSearchStart,
		select: (data) => ({ results: flattenSearchPages(data.pages) }),
		...options,
	});
}
