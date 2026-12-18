import type { ReadingListBook } from "@/features/readingList/server/queries/getReadingListWithBooks";

// The book the reader just finished, so a prompt about the next book in its
// series can show on any page. Kept in memory only: a reload drops it.
let finishedBook: ReadingListBook | null = null;
const listeners = new Set<() => void>();

function emit() {
	for (const listener of listeners) listener();
}

export function announceFinishedBook(book: ReadingListBook) {
	finishedBook = book;
	emit();
}

export function clearFinishedBook() {
	finishedBook = null;
	emit();
}

export function subscribeToFinishedBook(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

export function getFinishedBook() {
	return finishedBook;
}
