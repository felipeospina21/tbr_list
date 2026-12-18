"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/apiFetch";
import type { UpdateReadingProgressPayload } from "../schemas/updateReadingProgress.schema";
import { READING_ACTIVITY_QUERY_KEY } from "./useFetchReadingActivity";

export function useUpdateReadingProgress() {
	const queryClient = useQueryClient();

	return useMutation<unknown, Error, UpdateReadingProgressPayload>({
		mutationFn: (payload) =>
			apiFetch("/api/reading-progress", {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(payload),
			}),
		networkMode: "online",
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: READING_ACTIVITY_QUERY_KEY }),
	});
}
