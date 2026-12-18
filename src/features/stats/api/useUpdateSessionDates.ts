"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/apiFetch";
import type { UpdateSessionDatesPayload } from "../schemas/updateSessionDates.schema";
import { READING_ACTIVITY_QUERY_KEY } from "./useFetchReadingActivity";

export function useUpdateSessionDates() {
	const queryClient = useQueryClient();

	return useMutation<unknown, Error, UpdateSessionDatesPayload>({
		mutationFn: (payload) =>
			apiFetch("/api/reading-activity", {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(payload),
			}),
		networkMode: "online",
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: READING_ACTIVITY_QUERY_KEY }),
	});
}
