"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { READING_CHALLENGES_QUERY_KEY } from "@/features/challenges/api/useFetchReadingChallenges";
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
		// Pages read count toward page challenges, so their progress changes too.
		onSuccess: () =>
			Promise.all([
				queryClient.invalidateQueries({ queryKey: READING_ACTIVITY_QUERY_KEY }),
				queryClient.invalidateQueries({
					queryKey: READING_CHALLENGES_QUERY_KEY,
				}),
			]),
	});
}
