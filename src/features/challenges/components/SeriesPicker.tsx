"use client";
import { type FC, useMemo, useState } from "react";
import { Select } from "@/components/ui/Select";
import type { BooksByList } from "@/features/stats/utils/libraryStats";
import { buildSeriesProgress } from "@/features/stats/utils/seriesProgress";
import { Chips } from "./Chips";

const ALL_SERIES = 1_000;

type Mode = "next" | "whole";
const MODE_LABELS: Record<Mode, string> = {
	next: "Next book",
	whole: "Whole series",
};

interface SeriesPickerProps {
	lists: BooksByList | null;
	/** Selected series name, empty when none. */
	series: string;
	/** Selected book in "next book" mode, null for the whole series. */
	bookId: string | null;
	onChange: (series: string, bookId: string | null) => void;
}

export const SeriesPicker: FC<SeriesPickerProps> = ({
	lists,
	series,
	bookId,
	onChange,
}) => {
	const [mode, setMode] = useState<Mode>("next");

	const started = useMemo(
		() =>
			lists
				? buildSeriesProgress(lists, ALL_SERIES).filter(
						(entry) => entry.finished < entry.total,
					)
				: [],
		[lists],
	);

	if (!lists)
		return <p className="text-sm text-paper-dim">Loading series...</p>;
	if (started.length === 0) {
		return (
			<p className="text-sm text-paper-dim">
				Start a series first. Series you are reading or have finished a book of
				show up here.
			</p>
		);
	}

	const selected = started.find((entry) => entry.name === series);
	const unfinished =
		selected?.books.filter((book) => book.type !== "finished") ?? [];
	const canPickNext = unfinished.length > 0;
	const activeMode: Mode = mode === "next" && canPickNext ? "next" : "whole";
	const bookLabels = Object.fromEntries(
		unfinished.map((book) => [
			book.id,
			book.position === null ? book.title : `${book.position}. ${book.title}`,
		]),
	);

	const pickSeries = (key: string) => {
		const entry = started.find((item) => item.key === key);
		if (!entry) return;
		const next = entry.books.find((book) => book.type !== "finished");
		onChange(entry.name, mode === "next" ? (next?.id ?? null) : null);
	};

	const pickMode = (nextMode: Mode) => {
		setMode(nextMode);
		onChange(series, nextMode === "next" ? (unfinished[0]?.id ?? null) : null);
	};

	return (
		<>
			<label className="flex flex-col gap-2">
				<span className="text-xs text-paper-dim">Series you have started</span>
				<Select
					value={selected?.key ?? ""}
					onChange={(event) => pickSeries(event.target.value)}
					required
				>
					<option value="" disabled>
						Pick a series
					</option>
					{started.map((entry) => (
						<option key={entry.key} value={entry.key}>
							{entry.name} ({entry.finished} of {entry.total})
						</option>
					))}
				</Select>
			</label>
			{selected && (
				<>
					<Chips
						label="Goal"
						options={(canPickNext ? ["next", "whole"] : ["whole"]) as Mode[]}
						labels={MODE_LABELS}
						value={activeMode}
						onChange={pickMode}
					/>
					{!canPickNext && (
						<p className="text-xs text-paper-dim">
							The next book of this series is not in your lists yet. Add it to
							pick it as a goal.
						</p>
					)}
					{activeMode === "next" && (
						<Chips
							label="Book to finish"
							options={unfinished.map((book) => book.id)}
							labels={bookLabels}
							value={bookId}
							onChange={(id) => onChange(selected.name, id)}
						/>
					)}
				</>
			)}
		</>
	);
};
