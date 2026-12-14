import { AnimatePresence, Reorder } from "framer-motion";
import { FC, useEffect, useRef, useState } from "react";
import { useUpdateBookOrderMutation } from "@/features/readingList/api/useChangeBookPosition";
import { useFetchReadingList } from "@/features/readingList/api/useFetchReadingList";
import { ReadingListBook } from "@/features/readingList/server/queries/getReadingListWithBooks";
import { ReadingListType } from "@/features/readingList/types";
import {
	countActiveFilters,
	filterBooks,
	type ListFilters,
} from "../utils/listFilters";
import { cn } from "@/lib/utils";
import { Loader } from "../../../components/layout/Loader";
import { BookListActions } from "./BookListActions";
import { DraggableBookItem } from "./DraggableBookItem";

const EMPTY_BOOKS: ReadingListBook[] = [];
// Covers visible on first paint on a phone; load these eagerly for LCP.
const EAGER_COVER_COUNT = 3;
// Compact cards are half as tall, so twice as many are on screen.
const EAGER_COMPACT_COVER_COUNT = 6;

interface BooksListProps {
	currentList: ReadingListType;
	filters: ListFilters;
	onClearFilters: () => void;
	compact: boolean;
}

export const BooksList: FC<BooksListProps> = ({
	currentList,
	filters,
	onClearFilters,
	compact,
}) => {
	const listBooksQuery = useFetchReadingList(currentList);
	const serverBooks = listBooksQuery.data?.items?.books ?? EMPTY_BOOKS;
	const serverBooksSignature = serverBooks.map((book) => book.id).join("|");

	const [localBooks, setLocalBooks] = useState(serverBooks);
	const serverBooksRef = useRef(serverBooks);

	useEffect(() => {
		serverBooksRef.current = serverBooks;
	}, [serverBooks]);

	useEffect(() => {
		const nextBooks = serverBooksRef.current;
		const nextBooksSignature = nextBooks.map((book) => book.id).join("|");

		if (nextBooksSignature !== serverBooksSignature) return;

		setLocalBooks(nextBooks);
	}, [serverBooksSignature]);

	const mutation = useUpdateBookOrderMutation(currentList, {
		onError: (context) => {
			if (context?.previousBooks?.items?.books) {
				setLocalBooks(context.previousBooks.items.books);
			}
		},
		onSuccess: (responseData, payload) => {
			setLocalBooks((currentBooks) =>
				currentBooks.map((book) =>
					book.id === payload.bookId
						? { ...book, position: responseData.position }
						: book,
				),
			);
		},
	});

	const handleDragEnd = (draggedBookId: string) => {
		const movedItemIndex = localBooks.findIndex(
			(book) => book.id === draggedBookId,
		);

		if (movedItemIndex === -1) return;

		const movedBook = localBooks[movedItemIndex];
		const itemAbove = localBooks[movedItemIndex - 1];
		const itemBelow = localBooks[movedItemIndex + 1];

		// 1. Replicate your backend's fractional math
		let optimisticPosition = 1.0;

		if (!itemAbove && itemBelow) {
			optimisticPosition = itemBelow.position / 2;
		} else if (itemAbove && !itemBelow) {
			optimisticPosition = itemAbove.position + 1.0;
		} else if (itemAbove && itemBelow) {
			optimisticPosition = (itemAbove.position + itemBelow.position) / 2;
		}

		// 2. IMMEDIATELY update the local book's position property
		// This ensures that if the user drags a second book right away,
		// it uses this new math as a neighbor, not the stale server data.
		const updatedBooks = [...localBooks];
		updatedBooks[movedItemIndex] = {
			...movedBook,
			position: optimisticPosition,
		};
		setLocalBooks(updatedBooks);

		// 3. Fire the mutation with the correct neighbors
		mutation.mutate({
			listType: currentList,
			bookId: movedBook.id,
			abovePosition: itemAbove ? itemAbove.position : null,
			belowPosition: itemBelow ? itemBelow.position : null,
		});
	};

	const [optionsBook, setOptionsBook] = useState<ReadingListBook | null>(null);
	function onBookOptions(book: ReadingListBook) {
		setOptionsBook(book);
	}

	const isFiltered = countActiveFilters(filters) > 0;
	const visibleBooks = isFiltered
		? filterBooks(localBooks, filters)
		: localBooks;

	if (listBooksQuery.isLoading) {
		return <Loader />;
	}

	if (listBooksQuery.error) {
		return <>error</>;
	}

	return (
		// No overflow here: the page scrolls, and framer-motion's Reorder
		// auto-scroll targets the nearest overflow:auto ancestor.
		<div className="flex-1 pt-4 pb-2">
			<Reorder.Group
				axis="y"
				values={visibleBooks}
				// Reordering a filtered subset would drop the hidden books.
				onReorder={isFiltered ? () => {} : setLocalBooks}
				className={cn(
					"flex flex-col list-none p-0 m-0",
					compact ? "gap-1.5" : "gap-2.5",
				)}
			>
				<AnimatePresence>
					{visibleBooks.map((book, index) => (
						<DraggableBookItem
							key={book.id}
							book={book}
							onBookOptions={onBookOptions}
							handleDragEnd={() => handleDragEnd(book.id)}
							eagerImage={
								index <
								(compact ? EAGER_COMPACT_COVER_COUNT : EAGER_COVER_COUNT)
							}
							compact={compact}
							dragEnabled={!isFiltered}
						/>
					))}
				</AnimatePresence>
			</Reorder.Group>

			{isFiltered && visibleBooks.length === 0 && (
				<div className="text-center py-12 font-nunito">
					<p className="font-lora text-base text-paper-dim">
						No books match these filters
					</p>
					<button
						type="button"
						onClick={onClearFilters}
						className="mt-2 text-sm text-amber-bright underline-offset-4 hover:underline"
					>
						Clear filters
					</button>
				</div>
			)}

			{isFiltered && visibleBooks.length > 0 && (
				<p className="pt-4 text-center font-nunito text-xs text-stone-light">
					Clear filters to reorder
				</p>
			)}

			<BookListActions
				optionsBook={optionsBook}
				setOptionsBook={setOptionsBook}
				currentList={currentList}
			/>
		</div>
	);
};
