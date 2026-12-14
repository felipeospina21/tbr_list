"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import type { ListFilters } from "../utils/listFilters";
import {
	clearListFilters,
	parseListFilters,
	writeListFilters,
} from "../utils/listFilterParams";

/** List filters stored in the URL, so they survive reloads and back. */
export function useListFilters() {
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();

	const filters = useMemo(
		() => parseListFilters(new URLSearchParams(searchParams)),
		[searchParams],
	);

	// replace, not push: each chip tap should not add a history entry.
	const navigate = useCallback(
		(params: URLSearchParams) => {
			const query = params.toString();
			router.replace(query ? `${pathname}?${query}` : pathname, {
				scroll: false,
			});
		},
		[pathname, router],
	);

	const setFilters = useCallback(
		(next: ListFilters) =>
			navigate(writeListFilters(new URLSearchParams(searchParams), next)),
		[navigate, searchParams],
	);

	const clearFilters = useCallback(
		() => navigate(clearListFilters(new URLSearchParams(searchParams))),
		[navigate, searchParams],
	);

	return { filters, setFilters, clearFilters };
}
