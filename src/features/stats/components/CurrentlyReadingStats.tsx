"use client";
import { type FC, useState } from "react";
import { BookImage } from "@/features/readingList/components/BookImage";
import type { ReadingListBook } from "@/features/readingList/server/queries/getReadingListWithBooks";
import { formatDate } from "../utils/formatDate";
import { getDaysSince } from "../utils/readingActivity";
import { describeProgress } from "../utils/readingProgress";
import { ProgressEditor } from "./ProgressEditor";

function describeStart(start: Date) {
	const days = getDaysSince(start);
	const elapsed =
		days === 0 ? "today" : `${days} ${days === 1 ? "day" : "days"} ago`;

	return `Started ${formatDate(start, false)} · ${elapsed}`;
}

interface ProgressProps {
	book: ReadingListBook;
	percent: number | null;
}

const Progress: FC<ProgressProps> = ({ book, percent }) => {
	const [isEditing, setIsEditing] = useState(false);

	if (isEditing) {
		return (
			<ProgressEditor
				bookId={book.id}
				pages={book.pages}
				percent={percent}
				onDone={() => setIsEditing(false)}
			/>
		);
	}

	return (
		<div className="flex flex-col gap-1.5">
			<div
				role="progressbar"
				aria-label={`Progress in ${book.title}`}
				aria-valuemin={0}
				aria-valuemax={100}
				aria-valuenow={Math.round(percent ?? 0)}
				className="h-1.5 rounded-full bg-surface-high"
			>
				<div
					className="h-full rounded-full bg-amber"
					style={{ width: `${percent ?? 0}%` }}
				/>
			</div>
			<div className="flex items-center justify-between gap-3 text-xs">
				<span className="text-paper-dim">
					{percent === null
						? "No progress yet"
						: describeProgress(percent, book.pages)}
				</span>
				<button
					type="button"
					onClick={() => setIsEditing(true)}
					className="shrink-0 text-amber-bright underline-offset-4 hover:underline"
				>
					Update progress
				</button>
			</div>
		</div>
	);
};

interface CurrentlyReadingStatsProps {
	books: readonly ReadingListBook[];
	/** When each book was started, by book id. */
	startDates: ReadonlyMap<string, Date>;
	/** How far into each book, 0 to 100, by book id. */
	progress: ReadonlyMap<string, number>;
}

export const CurrentlyReadingStats: FC<CurrentlyReadingStatsProps> = ({
	books,
	startDates,
	progress,
}) => (
	<section className="flex flex-col gap-3">
		<h2 className="font-serif text-lg text-paper">Currently reading</h2>
		{books.length === 0 ? (
			<p className="text-sm text-paper-dim">Nothing in progress.</p>
		) : (
			<ul className="flex flex-col gap-5">
				{books.map((book) => {
					const start = startDates.get(book.id);

					return (
						<li key={book.id} className="flex flex-col gap-3">
							<div className="flex items-center gap-3">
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
							</div>
							<Progress book={book} percent={progress.get(book.id) ?? null} />
						</li>
					);
				})}
			</ul>
		)}
	</section>
);
