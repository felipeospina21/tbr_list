"use client";
import { X } from "lucide-react";
import { useState } from "react";
import { useFetchReadingList } from "@/features/readingList/api/useFetchReadingList";
import { useTransferBookBetweenReadingLists } from "@/features/readingList/api/useTransferBookBetweenReadingLists";
import { MoveDatePrompt } from "@/features/readingList/components/MoveDatePrompt";
import { useFetchReadingActivity } from "../api/useFetchReadingActivity";
import { useDismissedReminders } from "../hooks/useDismissedReminders";
import { getProgressByBook } from "../utils/readingActivity";
import { shouldRemindToFinish } from "../utils/readingProgress";

/**
 * A slim banner at the top of the page when a book is almost done, asking if
 * it is finished. It scrolls with the page and can be closed for good.
 */
export const FinishReminder = () => {
	const books = useFetchReadingList("reading").data?.items.books;
	const activity = useFetchReadingActivity().data;
	const { dismissed, isLoaded, dismiss } = useDismissedReminders();
	const transfer = useTransferBookBetweenReadingLists("reading");
	const [isAsking, setIsAsking] = useState(false);

	if (!isLoaded || !books || !activity) return null;

	const progress = getProgressByBook(activity);
	// The book closest to the end that has not been dismissed.
	const book = books
		.filter(
			(item) =>
				shouldRemindToFinish(progress.get(item.id) ?? null) &&
				!dismissed.includes(item.id),
		)
		.sort((a, b) => (progress.get(b.id) ?? 0) - (progress.get(a.id) ?? 0))[0];

	if (!book) return null;

	return (
		<aside
			aria-label="Finish reminder"
			className="mx-2 flex flex-col gap-3 rounded-xl border border-amber/30 bg-amber-dim px-3 py-2.5"
		>
			<div className="flex items-center justify-between gap-3">
				<p className="min-w-0 text-sm text-paper">
					Almost done with <span className="font-semibold">{book.title}</span>.
					Finished it?
				</p>
				<div className="flex shrink-0 items-center gap-1">
					{!isAsking && (
						<button
							type="button"
							onClick={() => setIsAsking(true)}
							className="rounded-lg bg-amber px-3 py-1.5 text-xs font-semibold text-night"
						>
							Mark finished
						</button>
					)}
					<button
						type="button"
						aria-label="Dismiss reminder"
						onClick={() => dismiss(book.id)}
						className="flex size-8 items-center justify-center rounded-lg text-paper-dim"
					>
						<X size={16} />
					</button>
				</div>
			</div>

			{isAsking && (
				<MoveDatePrompt
					target="finished"
					disabled={transfer.isPending}
					onConfirm={(date) =>
						transfer.mutate({ book, targetListType: "finished", date })
					}
					onBack={() => setIsAsking(false)}
				/>
			)}
		</aside>
	);
};
