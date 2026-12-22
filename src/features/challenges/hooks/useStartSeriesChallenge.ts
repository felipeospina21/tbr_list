"use client";
import { useMutation } from "@tanstack/react-query";
import { useAddSeriesBook } from "@/features/series/api/useAddSeriesBook";
import { useCreateChallenge } from "../api/useCreateChallenge";
import type { CreateChallengePayload } from "../schemas/challenge.schema";
import type { SeriesChallengeBook } from "../utils/seriesChallengeBooks";

export type StartSeriesChallengeInput = {
	challenge: CreateChallengePayload;
	seriesId: number;
	/** The library series name, so the server matches it to the challenge target. */
	seriesName: string;
	language: string | null;
	/** Books to add to the TBR list first, in order. */
	toAdd: SeriesChallengeBook[];
	/** Position of the picked next book, when it is one of `toAdd`. */
	pickedPosition?: number | null;
};

/** Adds missing books one by one, then creates the series challenge. */
export function useStartSeriesChallenge() {
	const addBook = useAddSeriesBook();
	const createChallenge = useCreateChallenge();

	return useMutation<void, Error, StartSeriesChallengeInput>({
		mutationFn: async (input) => {
			let bookId = input.challenge.bookId;

			for (const book of input.toAdd) {
				if (book.position === null) continue;
				try {
					const id = await addBook.mutateAsync({
						seriesId: input.seriesId,
						seriesName: input.seriesName,
						position: book.position,
						title: book.title,
						author: book.author,
						language: input.language,
						type: "to_be_read",
					});
					if (book.position === input.pickedPosition) bookId = id;
				} catch {
					throw new Error(
						`Could not add ${book.title}. Add it from search and try again.`,
					);
				}
			}

			try {
				await createChallenge.mutateAsync({ ...input.challenge, bookId });
			} catch {
				throw new Error("Could not save it.");
			}
		},
		networkMode: "online",
	});
}
