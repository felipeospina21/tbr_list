"use client";
import { type FC, useEffect, useMemo, useState } from "react";
import { Select } from "@/components/ui/Select";
import type { BooksByList } from "@/features/stats/utils/libraryStats";
import { buildSeriesProgress } from "@/features/stats/utils/seriesProgress";
import type { SeriesChallengeOptions } from "../hooks/useSeriesChallengeOptions";
import { bookLabel } from "../utils/seriesChallengeBooks";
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
	/** Books of the selected series, from Hardcover or the lists. */
	options: SeriesChallengeOptions;
	onChange: (series: string, bookId: string | null) => void;
}

export const SeriesPicker: FC<SeriesPickerProps> = ({
	lists,
	series,
	bookId,
	options,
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

	const selected = started.find((entry) => entry.name === series);
	const candidates = options.candidates;
	const loading = options.status === "loading";
	const canPickNext = candidates.length > 0;
	const activeMode: Mode = mode === "next" && canPickNext ? "next" : "whole";
	const bookLabels = Object.fromEntries(
		candidates.map((book) => [book.key, bookLabel(book)]),
	);
	const pickedBook = candidates.find((book) => book.key === bookId);
	const missingCount = options.missing.length;

	// Keep the picked book in sync with the mode and the loaded books.
	useEffect(() => {
		if (!selected || loading) return;
		if (activeMode === "whole") {
			if (bookId !== null) onChange(selected.name, null);
		} else if (!pickedBook) {
			onChange(selected.name, candidates[0]?.key ?? null);
		}
	}, [selected, loading, activeMode, bookId, pickedBook, candidates, onChange]);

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

	const pickSeries = (key: string) => {
		const entry = started.find((item) => item.key === key);
		if (entry) onChange(entry.name, null);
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
					{loading ? (
						<p className="text-sm text-paper-dim">Loading books...</p>
					) : (
						<>
							{options.failed && (
								<p className="text-xs text-paper-dim">
									Could not load the full series. Showing the books in your
									lists.
								</p>
							)}
							<Chips
								label="Goal"
								options={
									(canPickNext ? ["next", "whole"] : ["whole"]) as Mode[]
								}
								labels={MODE_LABELS}
								value={activeMode}
								onChange={setMode}
							/>
							{!canPickNext && options.status === "library" && (
								<p className="text-xs text-paper-dim">
									The next book of this series is not in your lists yet. Add it
									to pick it as a goal.
								</p>
							)}
							{activeMode === "next" && (
								<Chips
									label="Book to finish"
									options={candidates.map((book) => book.key)}
									labels={bookLabels}
									value={bookId}
									onChange={(id) => onChange(selected.name, id)}
								/>
							)}
							{activeMode === "next" && pickedBook?.listedId === null && (
								<p className="text-xs text-paper-dim">
									This book will be added to your TBR list.
								</p>
							)}
							{activeMode === "whole" && missingCount > 0 && (
								<p className="text-xs text-paper-dim">
									{missingCount === 1
										? "1 missing book will be added to your TBR list."
										: `${missingCount} missing books will be added to your TBR list.`}
								</p>
							)}
						</>
					)}
				</>
			)}
		</>
	);
};
