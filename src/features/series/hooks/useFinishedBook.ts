"use client";
import { useSyncExternalStore } from "react";
import { getFinishedBook, subscribeToFinishedBook } from "./finishedBookStore";

export function useFinishedBook() {
	return useSyncExternalStore(
		subscribeToFinishedBook,
		getFinishedBook,
		() => null,
	);
}
