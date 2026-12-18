import { BookOpen, MoreVertical } from "lucide-react";
import { FC, MouseEvent } from "react";
import { ReadingListBook } from "../server/queries/getReadingListWithBooks";

interface CompactBookMetadataProps {
	book: ReadingListBook;
	onBookOptions: (book: ReadingListBook) => void;
}

/** Title, author and pages only; the details drawer has the rest. */
export const CompactBookMetadata: FC<CompactBookMetadataProps> = ({
	book,
	onBookOptions,
}) => {
	function onBookOptionsClick(e: MouseEvent<HTMLButtonElement>) {
		e.preventDefault();
		onBookOptions(book);
	}

	return (
		<div className="flex-1 min-w-0 flex items-center gap-2 px-3">
			<div className="flex-1 min-w-0">
				<p className="font-lora text-sm font-semibold leading-tight truncate text-paper">
					{book.title}
				</p>
				<div className="flex items-center gap-2 mt-0.5 font-nunito text-xs text-paper-dim">
					<p className="min-w-0 truncate">{book.author}</p>
					{book.pages ? (
						<span className="flex shrink-0 items-center gap-1 text-[10.5px] font-semibold">
							<BookOpen size={11} /> {book.pages}
						</span>
					) : null}
				</div>
			</div>
			<button
				type="button"
				className="flex items-center justify-end min-w-9 h-full active:opacity-60 text-stone-light"
				onClick={onBookOptionsClick}
				aria-label="Book options"
			>
				<MoreVertical size={16} />
			</button>
		</div>
	);
};
