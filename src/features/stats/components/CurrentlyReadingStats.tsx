import type { FC } from "react";
import { BookImage } from "@/features/readingList/components/BookImage";
import type { ReadingListBook } from "@/features/readingList/server/queries/getReadingListWithBooks";

interface CurrentlyReadingStatsProps {
	books: readonly ReadingListBook[];
}

export const CurrentlyReadingStats: FC<CurrentlyReadingStatsProps> = ({
	books,
}) => (
	<section className="flex flex-col gap-3">
		<h2 className="font-serif text-lg text-paper">Currently reading</h2>
		{books.length === 0 ? (
			<p className="text-sm text-paper-dim">Nothing in progress.</p>
		) : (
			<ul className="flex flex-col gap-3">
				{books.map((book) => (
					<li key={book.id} className="flex items-center gap-3">
						<BookImage url={book.cover} title={book.title} compact />
						<div className="min-w-0">
							<p className="truncate text-sm text-paper">{book.title}</p>
							<p className="truncate text-xs text-paper-dim">
								{book.author}
								{book.pages ? ` · ${book.pages} pages` : null}
							</p>
						</div>
					</li>
				))}
			</ul>
		)}
	</section>
);
