"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/apiFetch";
import { READING_CHALLENGES_QUERY_KEY } from "./useFetchReadingChallenges";

export function useDeleteChallenge() {
	const queryClient = useQueryClient();

	return useMutation<unknown, Error, string>({
		mutationFn: (id) =>
			apiFetch("/api/reading-challenges", {
				method: "DELETE",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ id }),
			}),
		networkMode: "online",
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: READING_CHALLENGES_QUERY_KEY }),
	});
}
