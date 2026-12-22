"use client";
import { type FC, useMemo, useState } from "react";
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
	const names = Object.fromEntries(
		started.map((entry) => [entry.key, entry.name]),
	);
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
			<Chips
				label="Series you have started"
				options={started.map((entry) => entry.key)}
				labels={names}
				value={selected?.key ?? null}
				onChange={pickSeries}
			/>
			{selected && (
				<>
					<Chips
						label="Goal"
						options={["next", "whole"] as const}
						labels={MODE_LABELS}
						value={mode}
						onChange={pickMode}
					/>
					{mode === "next" && (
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
