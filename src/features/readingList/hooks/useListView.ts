"use client";

import { useCallback, useSyncExternalStore } from "react";

export const LIST_VIEWS = ["comfortable", "compact"] as const;
export type ListView = (typeof LIST_VIEWS)[number];

const STORAGE_KEY = "tbr:list-view";
const DEFAULT_VIEW: ListView = "comfortable";
// `storage` only fires in other tabs; this event updates the current one.
const CHANGE_EVENT = "tbr:list-view-change";
// Fallback when storage is blocked (some private modes): lasts the session.
let memoryView: ListView = DEFAULT_VIEW;

function isListView(value: string | null): value is ListView {
	return (LIST_VIEWS as readonly string[]).includes(value ?? "");
}

function readView(): ListView {
	try {
		const stored = window.localStorage.getItem(STORAGE_KEY);
		return isListView(stored) ? stored : memoryView;
	} catch {
		return memoryView;
	}
}

function subscribe(onChange: () => void) {
	window.addEventListener("storage", onChange);
	window.addEventListener(CHANGE_EVENT, onChange);
	return () => {
		window.removeEventListener("storage", onChange);
		window.removeEventListener(CHANGE_EVENT, onChange);
	};
}

/** The list layout, saved on this device and shared by every list. */
export function useListView() {
	const view = useSyncExternalStore(subscribe, readView, () => DEFAULT_VIEW);

	const setView = useCallback((next: ListView) => {
		memoryView = next;
		try {
			window.localStorage.setItem(STORAGE_KEY, next);
		} catch {
			// Not persisted; memoryView keeps it for this session.
		}
		window.dispatchEvent(new Event(CHANGE_EVENT));
	}, []);

	return { view, setView };
}
