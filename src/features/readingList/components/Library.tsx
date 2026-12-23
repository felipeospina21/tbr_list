"use client";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useFetchReadingList } from "@/features/readingList/api/useFetchReadingList";
import type { ReadingListBook } from "@/features/readingList/server/queries/getReadingListWithBooks";
import { ReadingListType } from "@/features/readingList/types";
import { useListFilters } from "../hooks/useListFilters";
import { useListView } from "../hooks/useListView";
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

	return (
		<div className="flex flex-col h-full">
			{/* Stays at the top while the list scrolls. The negative margins
			    pull it over the shell's padding so it covers the full width. */}
			<div className="sticky top-0 z-20 -mx-2 -mt-2 bg-[#0d1110]/50 px-2 pt-2 pb-2 backdrop-blur-md">
				<div className="flex gap-2">
					<div className="flex-1 min-w-0">
						<Shelves currentList={currentList} />
					</div>
					<FilterButton
						activeCount={activeCount}
						onClick={() => setFiltersOpen(true)}
					/>
				</div>

				{activeCount > 0 && (
					<ActiveFiltersLine
						labels={describeFilters(filters)}
						matching={filterBooks(books, filters).length}
						total={books.length}
						onOpen={() => setFiltersOpen(true)}
						onClear={clearFilters}
					/>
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
