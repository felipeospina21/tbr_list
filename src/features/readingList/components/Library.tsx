"use client";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useFetchReadingList } from "@/features/readingList/api/useFetchReadingList";
import type { ReadingListBook } from "@/features/readingList/server/queries/getReadingListWithBooks";
import { ReadingListType } from "@/features/readingList/types";
import { cn } from "@/lib/utils";
import { useListFilters } from "../hooks/useListFilters";
import { useListView } from "../hooks/useListView";
import { useScrolledPast } from "../hooks/useScrolledPast";
import { describeFilters } from "../utils/listFilterLabels";
import { countActiveFilters, filterBooks } from "../utils/listFilters";
import { ActiveFiltersLine } from "./ActiveFiltersLine";
import { BooksList } from "./BooksList";
import { FilterButton } from "./FilterButton";
import { FilterDrawer } from "./FilterDrawer";
import { Shelves } from "./Shelves";

const EMPTY_BOOKS: ReadingListBook[] = [];

export const Library = () => {
	const searchParams = useSearchParams();

	// Read the current list from the URL, fallback to 'to_be_read'
	const currentList = (searchParams.get("type") ||
		"to_be_read") as ReadingListType;

	const books =
		useFetchReadingList(currentList).data?.items.books ?? EMPTY_BOOKS;
	const { filters, setFilters, clearFilters } = useListFilters();
	const [filtersOpen, setFiltersOpen] = useState(false);
	const { view, setView } = useListView();
	const activeCount = countActiveFilters(filters);
	const compact = useScrolledPast();

	return (
		<div className="flex flex-col h-full">
			{/* Stays at the top while the list scrolls and shrinks to the tabs
			    and filter button. The negative margins pull it over the shell's
			    padding so it covers the full width. */}
			<div
				className={cn(
					"sticky top-0 z-20 -mx-2 -mt-2 bg-[#0d1110] px-2 pt-2 transition-[padding,box-shadow] duration-200",
					compact ? "pb-1 shadow-[0_1px_0_rgba(255,255,255,0.06)]" : "pb-2",
				)}
			>
				<div className="flex gap-2">
					<div className="flex-1 min-w-0">
						<Shelves currentList={currentList} compact={compact} />
					</div>
					<FilterButton
						compact={compact}
						activeCount={activeCount}
						onClick={() => setFiltersOpen(true)}
					/>
				</div>

				{activeCount > 0 && (
					<div
						className={cn(
							"grid transition-[grid-template-rows,opacity] duration-200",
							compact ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr]",
						)}
					>
						<div className="overflow-hidden">
							<ActiveFiltersLine
								labels={describeFilters(filters)}
								matching={filterBooks(books, filters).length}
								total={books.length}
								onOpen={() => setFiltersOpen(true)}
								onClear={clearFilters}
							/>
						</div>
					</div>
				)}
			</div>

			{/* Keyed by list so each list mounts fresh instead of animating
			    the previous list's books out while the new ones come in. */}
			<BooksList
				key={currentList}
				currentList={currentList}
				filters={filters}
				onClearFilters={clearFilters}
				compact={view === "compact"}
			/>

			<FilterDrawer
				open={filtersOpen}
				onOpenChange={setFiltersOpen}
				books={books}
				filters={filters}
				onChange={setFilters}
				onClear={clearFilters}
				view={view}
				onViewChange={setView}
			/>
		</div>
	);
};
