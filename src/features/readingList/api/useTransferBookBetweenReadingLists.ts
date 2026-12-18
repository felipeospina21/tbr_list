"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { FetchRedingLists } from "@/app/api/reading-list/route";
import type { ReadingListBook } from "@/features/readingList/server/queries/getReadingListWithBooks";
import { SUGGESTIONS_QUERY_KEY } from "@/features/suggestions/api/useFetchSuggestions";
import { announceFinishedBook } from "@/features/series/hooks/finishedBookStore";
import { apiFetch } from "@/lib/api/apiFetch";
import type { ReadingListType } from "../types";
import {
	getReadingListQueryKey,
	READING_LIST_QUERY_KEY,
} from "./readingListQueryKeys";

interface TransferBookInput {
	book: ReadingListBook;
	targetListType: ReadingListType;
	/** ISO date the book was started, finished or dropped. Defaults to now. */
	date?: string;
}

interface TransferBookContext {
	previousSourceSnapshot?: FetchRedingLists;
	previousTargetSnapshot?: FetchRedingLists;
	targetQueryKey: ReturnType<typeof getReadingListQueryKey>;
}

interface TransferReadingListBookResponse {
	bookId: string;
	sourceListType: ReadingListType;
	targetListType: ReadingListType;
}

function removeBookFromSnapshot(
	snapshot: FetchRedingLists | undefined,
	bookId: string,
) {
	if (!snapshot) {
		return snapshot;
	}

	const books = snapshot.items.books.filter((book) => book.id !== bookId);

	return {
		...snapshot,
		items: {
			...snapshot.items,
			books,
			pages: books.reduce(
				(sum, book) => sum + (typeof book.pages === "number" ? book.pages : 0),
				0,
			),
		},
	};
}

function appendBookToSnapshot(
	snapshot: FetchRedingLists | undefined,
	book: ReadingListBook,
) {
	if (!snapshot) {
		return snapshot;
	}

	const books = [
		...snapshot.items.books.filter(
			(existingBook) => existingBook.id !== book.id,
		),
		book,
	];

	return {
		...snapshot,
		items: {
			...snapshot.items,
			books,
			pages: books.reduce(
				(sum, currentBook) =>
					sum + (typeof currentBook.pages === "number" ? currentBook.pages : 0),
				0,
			),
		},
	};
}

export async function transferReadingListBook(
	sourceListType: ReadingListType,
	targetListType: ReadingListType,
	bookId: string,
	date?: string,
): Promise<TransferReadingListBookResponse> {
	return apiFetch<TransferReadingListBookResponse>(`/api/reading-list`, {
		method: "PATCH",
		headers: {
			"Content-Type": "application/json",
		},
		body: JSON.stringify({ bookId, sourceListType, targetListType, date }),
	});
}

export function useTransferBookBetweenReadingLists(
	sourceListType: ReadingListType,
) {
	const queryClient = useQueryClient();
	const sourceQueryKey = getReadingListQueryKey(sourceListType);

	return useMutation<
		TransferReadingListBookResponse,
		Error,
		TransferBookInput,
		TransferBookContext
	>({
		mutationFn: ({ book, targetListType, date }) =>
			transferReadingListBook(sourceListType, targetListType, book.id, date),
		networkMode: "online",
		onMutate: async ({ book, targetListType }) => {
			const targetQueryKey = getReadingListQueryKey(targetListType);

			await Promise.all([
				queryClient.cancelQueries({ queryKey: sourceQueryKey }),
				queryClient.cancelQueries({ queryKey: targetQueryKey }),
			]);

			const previousSourceSnapshot =
				queryClient.getQueryData<FetchRedingLists>(sourceQueryKey);
			const previousTargetSnapshot =
				queryClient.getQueryData<FetchRedingLists>(targetQueryKey);

			queryClient.setQueryData<FetchRedingLists | undefined>(
				sourceQueryKey,
				(snapshot) => removeBookFromSnapshot(snapshot, book.id),
			);
			queryClient.setQueryData<FetchRedingLists | undefined>(
				targetQueryKey,
				(snapshot) => appendBookToSnapshot(snapshot, book),
			);

			return {
				previousSourceSnapshot,
				previousTargetSnapshot,
				targetQueryKey,
			};
		},
		onError: (_error, _input, context) => {
			if (!context) {
				return;
			}

			if (context.previousSourceSnapshot) {
				queryClient.setQueryData(
					sourceQueryKey,
					context.previousSourceSnapshot,
				);
			}

			if (context.previousTargetSnapshot) {
				queryClient.setQueryData(
					context.targetQueryKey,
					context.previousTargetSnapshot,
				);
			}
		},
		onSuccess: (_snapshot, input, context) => {
			if (input.targetListType === "finished") {
				announceFinishedBook(input.book);
				// A finished book changes what to suggest next.
				void queryClient.invalidateQueries({
					queryKey: SUGGESTIONS_QUERY_KEY,
				});
			}

			if (!context) {
				return;
			}

			void queryClient.invalidateQueries({ queryKey: sourceQueryKey });
			void queryClient.invalidateQueries({ queryKey: context.targetQueryKey });
			void queryClient.invalidateQueries({
				queryKey: [...READING_LIST_QUERY_KEY, "activity"],
			});
		},
	});
}
