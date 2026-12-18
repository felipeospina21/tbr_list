"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getReadingListQueryKey } from "@/features/readingList/api/readingListQueryKeys";
import { apiFetch } from "@/lib/api/apiFetch";
import type { AddSuggestedBookPayload } from "../schemas/suggestions.schema";
import { removeSuggestionFromCache } from "./removeSuggestionFromCache";

type AddSuggestedBookInput = AddSuggestedBookPayload & { suggestionId: string };

export function useAddSuggestedBook() {
	const queryClient = useQueryClient();

	return useMutation<unknown, Error, AddSuggestedBookInput>({
		mutationFn: ({ title, author }) =>
			apiFetch("/api/suggestions/add", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ title, author }),
			}),
		networkMode: "online",
		onSuccess: (_data, { suggestionId }) => {
			removeSuggestionFromCache(queryClient, suggestionId);
			return queryClient.invalidateQueries({
				queryKey: getReadingListQueryKey("to_be_read"),
			});
		},
	});
}
