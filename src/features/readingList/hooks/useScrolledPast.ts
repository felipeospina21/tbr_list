"use client";

import { useEffect, useState } from "react";

const SHRINK_AT = 48;
// Lower than SHRINK_AT so the bar changing height cannot flip it back and forth.
const EXPAND_AT = 16;

/** True once the page has scrolled down past the top. */
export function useScrolledPast() {
	const [scrolled, setScrolled] = useState(false);

	useEffect(() => {
		const update = () =>
			setScrolled((prev) => window.scrollY > (prev ? EXPAND_AT : SHRINK_AT));

		update();
		window.addEventListener("scroll", update, { passive: true });
		return () => window.removeEventListener("scroll", update);
	}, []);

	return scrolled;
}
