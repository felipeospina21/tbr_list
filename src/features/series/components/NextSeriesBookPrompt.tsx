"use client";
import { X } from "lucide-react";
import Link from "next/link";
import { useFetchReadingList } from "@/features/readingList/api/useFetchReadingList";
import { useTransferBookBetweenReadingLists } from "@/features/readingList/api/useTransferBookBetweenReadingLists";
import { useAddSeriesBook } from "../api/useAddSeriesBook";
import { toSeriesLanguage, useFetchSeries } from "../api/useFetchSeries";
import { clearFinishedBook } from "../hooks/finishedBookStore";
import { useFinishedBook } from "../hooks/useFinishedBook";
import {
	findSeriesBookInLists,
	getNextSeriesBook,
} from "../utils/nextInSeries";

const buttonClass =
	"rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-50";

/**
 * After a book of a series is finished, offers to start the next one or add
 * it to the TBR list, whether or not it is already in the lists. A slim,
 * closable banner that scrolls with the page.
 */
export const NextSeriesBookPrompt = () => {
	const finished = useFinishedBook();
	const series = useFetchSeries(
		finished?.seriesId ?? null,
		toSeriesLanguage(finished?.language),
	);
	const toBeRead = useFetchReadingList("to_be_read").data?.items.books;
	const reading = useFetchReadingList("reading").data?.items.books;
	const done = useFetchReadingList("finished").data?.items.books;
	const dropped = useFetchReadingList("did_not_finish").data?.items.books;

	const transfer = useTransferBookBetweenReadingLists("to_be_read");
	const addBook = useAddSeriesBook();

	if (
		!finished ||
		finished.seriesId === null ||
		finished.seriesPosition === null ||
		!series.data ||
		!toBeRead ||
		!reading ||
		!done ||
		!dropped
	) {
		return null;
	}

	const next = getNextSeriesBook(series.data.books, finished.seriesPosition);
	if (!next) return null;

	const existing = findSeriesBookInLists(
		{
			to_be_read: toBeRead,
			reading,
			finished: done,
			did_not_finish: dropped,
		},
		finished.seriesId,
		next.position,
	);

	// Already being read, finished or dropped: nothing to offer.
	if (existing && existing.list !== "to_be_read") return null;

	const isPending = transfer.isPending || addBook.isPending;
	const error = transfer.error ?? addBook.error;

	const addToList = (type: "to_be_read" | "reading") =>
		addBook.mutate(
			{
				seriesId: finished.seriesId as number,
				seriesName: finished.seriesName ?? series.data.name,
				position: next.position,
				title: next.title,
				author: next.author,
				language: toSeriesLanguage(finished.language),
				type,
			},
			{ onSuccess: clearFinishedBook },
		);

	const start = () =>
		existing
			? transfer.mutate(
					{ book: existing.book, targetListType: "reading" },
					{ onSuccess: clearFinishedBook },
				)
			: addToList("reading");

	return (
		<aside
			aria-label="Next book in the series"
			className="mx-2 flex flex-col gap-3 rounded-xl border border-amber/30 bg-amber-dim px-3 py-2.5"
		>
			<div className="flex items-start justify-between gap-3">
				<p className="min-w-0 text-sm text-paper">
					You finished <span className="font-semibold">{finished.title}</span>.
					Next in {series.data.name}:{" "}
					<span className="font-semibold">{next.title}</span>.
				</p>
				<button
					type="button"
					aria-label="Dismiss"
					onClick={clearFinishedBook}
					className="flex size-8 shrink-0 items-center justify-center rounded-lg text-paper-dim"
				>
					<X size={16} />
				</button>
			</div>

			<div className="flex flex-wrap gap-2">
				<button
					type="button"
					disabled={isPending}
					onClick={start}
					className={`${buttonClass} bg-amber text-night`}
				>
					Start reading
				</button>
				{!existing && (
					<button
						type="button"
						disabled={isPending}
						onClick={() => addToList("to_be_read")}
						className={`${buttonClass} bg-surface text-paper`}
					>
						Add to TBR
					</button>
				)}
			</div>

			{error && (
				<p role="alert" className="text-xs text-ember">
					{error.message}{" "}
					<Link
						href={`/reading-app/search?q=${encodeURIComponent(`${next.title} ${next.author}`.trim())}`}
						className="underline"
					>
						Search for it
					</Link>
				</p>
			)}
		</aside>
	);
};
