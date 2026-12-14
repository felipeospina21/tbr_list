import { AnimatePresence, Reorder } from "framer-motion";
import { FC, useEffect, useRef, useState } from "react";
import { useUpdateBookOrderMutation } from "@/features/readingList/api/useChangeBookPosition";
import { useFetchReadingList } from "@/features/readingList/api/useFetchReadingList";
import { ReadingListBook } from "@/features/readingList/server/queries/getReadingListWithBooks";
import { ReadingListType } from "@/features/readingList/types";
import { Loader } from "../../../components/layout/Loader";
import { BookListActions } from "./BookListActions";
import { DraggableBookItem } from "./DraggableBookItem";

const EMPTY_BOOKS: ReadingListBook[] = [];
// Covers visible on first paint on a phone; load these eagerly for LCP.
const EAGER_COVER_COUNT = 3;

interface BooksListProps {
	currentList: ReadingListType;
}

export const BooksList: FC<BooksListProps> = ({ currentList }) => {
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
				values={localBooks}
				onReorder={setLocalBooks}
				className="flex flex-col gap-2.5 list-none p-0 m-0"
			>
				<AnimatePresence>
					{localBooks?.map((book, index) => (
						<DraggableBookItem
							key={book.id}
							book={book}
							onBookOptions={onBookOptions}
							handleDragEnd={() => handleDragEnd(book.id)}
							eagerImage={index < EAGER_COVER_COUNT}
						/>
					))}
				</AnimatePresence>
			</Reorder.Group>

			<BookListActions
				optionsBook={optionsBook}
				setOptionsBook={setOptionsBook}
				currentList={currentList}
			/>
		</div>
	);
};
