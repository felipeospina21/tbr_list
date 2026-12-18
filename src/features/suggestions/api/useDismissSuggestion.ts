"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/apiFetch";
import { removeSuggestionFromCache } from "./removeSuggestionFromCache";

/** "Not interested": the suggestion goes away and is not offered again. */
export function useDismissSuggestion() {
	const queryClient = useQueryClient();

	return useMutation<unknown, Error, string>({
		mutationFn: (bookId) =>
			apiFetch("/api/suggestions/dismiss", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ bookId }),
			}),
		networkMode: "online",
		onMutate: (bookId) => removeSuggestionFromCache(queryClient, bookId),
	});
}
