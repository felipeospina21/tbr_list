"use client";
import { type FC, useState } from "react";
import { useFetchReadingActivity } from "../api/useFetchReadingActivity";
import { useUpdateSessionDates } from "../api/useUpdateSessionDates";
import { fromDateInput, toDateInput } from "../utils/dateInput";
import type { ActivityEntry } from "../utils/readingActivity";

const END_LABELS = {
	reading: null,
	finished: "Finished",
	did_not_finish: "Dropped",
} as const;

const dateFormatter = new Intl.DateTimeFormat("en-US", {
	month: "short",
	day: "numeric",
	year: "numeric",
});

const formatDate = (iso: string | null) =>
	iso ? dateFormatter.format(new Date(iso)) : "not set";

const today = () => toDateInput(new Date().toISOString());

const inputClass =
	"w-full rounded-lg border border-stone bg-surface px-3 py-2 text-sm text-paper [color-scheme:dark]";

interface FormProps {
	entry: ActivityEntry;
	onDone: () => void;
}

const DatesForm: FC<FormProps> = ({ entry, onDone }) => {
	const endLabel = END_LABELS[entry.status];
	const savedEnd = entry.status === "finished" ? entry.finishedAt : entry.dnfAt;

	const [started, setStarted] = useState(toDateInput(entry.startedReadingAt));
	const [ended, setEnded] = useState(toDateInput(savedEnd));
	const mutation = useUpdateSessionDates();

	const needsEnd = entry.status === "finished" && !ended;
	const isReversed = Boolean(started && ended && started > ended);
	const error = needsEnd
		? "Add the finish date."
		: isReversed
			? "Start must be on or before the end date."
			: null;

	const save = () =>
		mutation.mutate(
			{
				bookId: entry.bookId,
				startedReadingAt: started ? fromDateInput(started) : null,
				endedAt: endLabel && ended ? fromDateInput(ended) : null,
			},
			{ onSuccess: onDone },
		);

	return (
		<div className="flex flex-col gap-3">
			<label className="flex flex-col gap-1 text-xs text-paper-dim">
				Started
				<input
					type="date"
					className={inputClass}
					value={started}
					max={today()}
					onChange={(event) => setStarted(event.target.value)}
				/>
			</label>
			{endLabel && (
				<label className="flex flex-col gap-1 text-xs text-paper-dim">
					{endLabel}
					<input
						type="date"
						className={inputClass}
						value={ended}
						max={today()}
						onChange={(event) => setEnded(event.target.value)}
					/>
				</label>
			)}
			{(error || mutation.isError) && (
				<p role="alert" className="text-xs text-ember">
					{error ?? "Could not save the dates. Try again."}
				</p>
			)}
			<div className="flex gap-2">
				<button
					type="button"
					disabled={Boolean(error) || mutation.isPending}
					onClick={save}
					className="rounded-lg bg-amber px-4 py-2 text-sm font-semibold text-night disabled:opacity-50"
				>
					Save
				</button>
				<button
					type="button"
					onClick={onDone}
					className="rounded-lg px-4 py-2 text-sm text-paper-dim"
				>
					Cancel
				</button>
			</div>
		</div>
	);
};

interface BookDatesEditorProps {
	bookId: string;
}

/** Start and end dates of a book, with a way to fix them. Nothing for TBR books. */
export const BookDatesEditor: FC<BookDatesEditorProps> = ({ bookId }) => {
	const entry = useFetchReadingActivity().data?.find(
		(item) => item.bookId === bookId,
	);
	const [isEditing, setIsEditing] = useState(false);

	if (!entry) return null;

	const endLabel = END_LABELS[entry.status];
	const savedEnd = entry.status === "finished" ? entry.finishedAt : entry.dnfAt;

	return (
		<div className="flex flex-col gap-2 px-4 py-3 text-sm">
			{isEditing ? (
				<DatesForm entry={entry} onDone={() => setIsEditing(false)} />
			) : (
				<div className="flex items-center justify-between gap-3">
					<p className="text-paper-dim">
						Started {formatDate(entry.startedReadingAt)}
						{endLabel && ` · ${endLabel} ${formatDate(savedEnd)}`}
					</p>
					<button
						type="button"
						onClick={() => setIsEditing(true)}
						className="shrink-0 text-amber-bright underline-offset-4 hover:underline"
					>
						Edit dates
					</button>
				</div>
			)}
		</div>
	);
};
