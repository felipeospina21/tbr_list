"use client";
import { type FC, type ReactNode, useSyncExternalStore } from "react";

const subscribe = () => () => {};

interface ClientOnlyProps {
	children: ReactNode;
	/** Shown on the server and while the page hydrates. */
	fallback?: ReactNode;
}

/**
 * Renders its children only in the browser, after hydration. Used for UI
 * that is built from the persisted query cache: the server cannot know that
 * data, and a cache restored before a part of the page hydrates would
 * otherwise differ from the server's HTML.
 */
export const ClientOnly: FC<ClientOnlyProps> = ({
	children,
	fallback = null,
}) => {
	// The server snapshot is used while hydrating, so the first client render
	// matches the server; React then switches to the client snapshot.
	const isClient = useSyncExternalStore(
		subscribe,
		() => true,
		() => false,
	);

	return isClient ? children : fallback;
};
