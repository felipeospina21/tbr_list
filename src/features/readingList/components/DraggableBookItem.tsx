import { Reorder, useDragControls } from "framer-motion";
import { FC } from "react";
import { ReadingListBook } from "@/features/readingList/server/queries/getReadingListWithBooks";
import { BookDetailsDrawer } from "./BookDetailsDrawer";
import { BookHandle } from "./BookHandle";
import { BookImage } from "./BookImage";
import { BookMetadata } from "./BookMetadata";
import { CompactBookMetadata } from "./CompactBookMetadata";

interface DraggableBookItemProps {
	book: ReadingListBook;
	onBookOptions: (book: ReadingListBook) => void;
	handleDragEnd: () => void;
	eagerImage?: boolean;
	/** Off while the list is filtered: hidden books make positions ambiguous. */
	dragEnabled?: boolean;
	compact?: boolean;
}
export const DraggableBookItem: FC<DraggableBookItemProps> = ({
	book,
	onBookOptions,
	handleDragEnd,
	eagerImage = false,
	dragEnabled = true,
	compact = false,
}) => {
	const controls = useDragControls();

	return (
		<Reorder.Item
			key={book.id}
			value={book}
			dragListener={false}
			dragControls={controls}
			onDragEnd={handleDragEnd}
			className="list-none"
		>
			<BookDetailsDrawer
				trigger={
					<div className="flex w-full min-w-0">
						<BookImage
							url={book.cover}
							title={book.title}
							eager={eagerImage}
							compact={compact}
						/>
						{compact ? (
							<CompactBookMetadata book={book} onBookOptions={onBookOptions} />
						) : (
							<BookMetadata book={book} onBookOptions={onBookOptions} />
						)}
					</div>
				}
				book={book}
			>
				{dragEnabled && <BookHandle controls={controls} />}
			</BookDetailsDrawer>
		</Reorder.Item>
	);
};
