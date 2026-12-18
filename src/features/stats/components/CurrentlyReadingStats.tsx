import type { FC } from "react";
import { BookImage } from "@/features/readingList/components/BookImage";
import type { ReadingListBook } from "@/features/readingList/server/queries/getReadingListWithBooks";
import { getDaysSince } from "../utils/readingActivity";

const startFormatter = new Intl.DateTimeFormat("en-US", {
	month: "short",
	day: "numeric",
});

function describeStart(start: Date) {
	const days = getDaysSince(start);
	const elapsed =
		days === 0 ? "today" : `${days} ${days === 1 ? "day" : "days"} ago`;

	return `Started ${startFormatter.format(start)} · ${elapsed}`;
}

interface CurrentlyReadingStatsProps {
	books: readonly ReadingListBook[];
	/** When each book was started, by book id. */
	startDates: ReadonlyMap<string, Date>;
}

export const CurrentlyReadingStats: FC<CurrentlyReadingStatsProps> = ({
	books,
	startDates,
}) => (
	<section className="flex flex-col gap-3">
		<h2 className="font-serif text-lg text-paper">Currently reading</h2>
		{books.length === 0 ? (
			<p className="text-sm text-paper-dim">Nothing in progress.</p>
		) : (
			<ul className="flex flex-col gap-3">
				{books.map((book) => {
					const start = startDates.get(book.id);

					return (
						<li key={book.id} className="flex items-center gap-3">
							<BookImage url={book.cover} title={book.title} compact />
							<div className="min-w-0">
								<p className="truncate text-sm text-paper">{book.title}</p>
								<p className="truncate text-xs text-paper-dim">
									{book.author}
									{book.pages ? ` · ${book.pages} pages` : null}
								</p>
								{start && (
									<p className="truncate text-xs text-amber-bright">
										{describeStart(start)}
									</p>
								)}
							</div>
						</li>
					);
				})}
			</ul>
		)}
	</section>
);
