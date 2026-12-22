"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/apiFetch";
import type { CreateChallengePayload } from "../schemas/challenge.schema";
import { READING_CHALLENGES_QUERY_KEY } from "./useFetchReadingChallenges";

export function useCreateChallenge() {
	const queryClient = useQueryClient();

	return useMutation<unknown, Error, CreateChallengePayload>({
		mutationFn: (payload) =>
			apiFetch("/api/reading-challenges", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(payload),
			}),
		networkMode: "online",
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: READING_CHALLENGES_QUERY_KEY }),
	});
}
