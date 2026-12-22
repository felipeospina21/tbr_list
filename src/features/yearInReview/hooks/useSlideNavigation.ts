"use client";

import { useCallback, useEffect, useState } from "react";

/** Current slide index with clamped next/prev and arrow-key support. */
export function useSlideNavigation(count: number) {
	const [index, setIndex] = useState(0);

	const next = useCallback(
		() => setIndex((i) => Math.min(i + 1, count - 1)),
		[count],
	);
	const prev = useCallback(() => setIndex((i) => Math.max(i - 1, 0)), []);

	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === "ArrowRight") next();
			if (event.key === "ArrowLeft") prev();
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [next, prev]);

	return {
		index,
		next,
		prev,
		isFirst: index === 0,
		isLast: index === count - 1,
	};
}
