"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { READING_LIST_QUERY_KEY } from "@/features/readingList/api/readingListQueryKeys";
import { apiFetch } from "@/lib/api/apiFetch";
import type { AddSeriesBookPayload } from "../schemas/addSeriesBook.schema";

export function useAddSeriesBook() {
	const queryClient = useQueryClient();

	return useMutation<unknown, Error, AddSeriesBookPayload>({
		mutationFn: (payload) =>
			apiFetch("/api/series-book", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(payload),
			}),
		networkMode: "online",
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: READING_LIST_QUERY_KEY }),
	});
}
