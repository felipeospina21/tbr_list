"use client";
import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "tbr:dismissed-finish-reminders";

function read(): string[] {
	try {
		const stored: unknown = JSON.parse(
			window.localStorage.getItem(STORAGE_KEY) ?? "[]",
		);
		return Array.isArray(stored)
			? stored.filter((id): id is string => typeof id === "string")
			: [];
	} catch {
		return [];
	}
}

/**
 * Books whose "have you finished it?" reminder was closed, kept on this
 * device. `isLoaded` is false until storage is read, so a closed reminder
 * does not flash on screen.
 */
export function useDismissedReminders() {
	const [dismissed, setDismissed] = useState<string[]>([]);
	const [isLoaded, setIsLoaded] = useState(false);

	useEffect(() => {
		setDismissed(read());
		setIsLoaded(true);
	}, []);

	const dismiss = useCallback((bookId: string) => {
		const next = [...new Set([...read(), bookId])];
		setDismissed(next);
		try {
			window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
		} catch {
			// Storage can be full or blocked; the reminder is closed for now.
		}
	}, []);

	return { dismissed, isLoaded, dismiss };
}
