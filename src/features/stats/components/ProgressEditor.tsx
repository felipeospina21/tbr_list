"use client";
import { type FC, useState } from "react";
import { cn } from "@/lib/utils";
import { useUpdateReadingProgress } from "../api/useUpdateReadingProgress";
import {
	type ProgressMode,
	parseProgress,
	percentToPage,
} from "../utils/readingProgress";

interface ProgressEditorProps {
	bookId: string;
	pages: number | null;
	/** Current progress, 0 to 100. */
	percent: number | null;
	onDone: () => void;
}

/** Sets how far into a book you are, as a percentage or a page number. */
export const ProgressEditor: FC<ProgressEditorProps> = ({
	bookId,
	pages,
	percent,
	onDone,
}) => {
	const [mode, setMode] = useState<ProgressMode>("percent");
	const [value, setValue] = useState(
		percent === null ? "" : String(Math.round(percent)),
	);
	const mutation = useUpdateReadingProgress();

	const parsed = parseProgress(value, mode, pages);
	const error = value === "" || "percent" in parsed ? null : parsed.error;

	const switchMode = (next: ProgressMode) => {
		if (next === mode) return;
		// Keep the same progress in the other unit.
		if ("percent" in parsed && pages) {
			setValue(
				String(
					next === "page"
						? percentToPage(parsed.percent, pages)
						: Math.round(parsed.percent),
				),
			);
		}
		setMode(next);
	};

	const save = () => {
		if ("error" in parsed) return;
		mutation.mutate({ bookId, percent: parsed.percent }, { onSuccess: onDone });
	};

	return (
		<div className="flex flex-col gap-2">
			<div className="flex items-center gap-2">
				<input
					type="number"
					inputMode="numeric"
					min={0}
					aria-label={mode === "percent" ? "Percent read" : "Page you are on"}
					className="w-24 rounded-lg border border-stone bg-surface px-3 py-2 text-sm text-paper"
					value={value}
					onChange={(event) => setValue(event.target.value)}
				/>
				<div className="flex rounded-lg bg-surface p-0.5">
					{(["percent", "page"] as const).map((option) => (
						<button
							key={option}
							type="button"
							disabled={option === "page" && !pages}
							aria-pressed={mode === option}
							onClick={() => switchMode(option)}
							className={cn(
								"rounded-md px-3 py-1.5 text-xs font-semibold disabled:opacity-40",
								mode === option
									? "bg-amber-dim text-amber-bright"
									: "text-paper-dim",
							)}
						>
							{option === "percent" ? "%" : "Page"}
						</button>
					))}
				</div>
			</div>
			{(error || mutation.isError) && (
				<p role="alert" className="text-xs text-ember">
					{error ?? "Could not save the progress. Try again."}
				</p>
			)}
			<div className="flex gap-2">
				<button
					type="button"
					disabled={"error" in parsed || mutation.isPending}
					onClick={save}
					className="rounded-lg bg-amber px-4 py-1.5 text-sm font-semibold text-night disabled:opacity-50"
				>
					Save
				</button>
				<button
					type="button"
					onClick={onDone}
					className="px-3 py-1.5 text-sm text-paper-dim"
				>
					Cancel
				</button>
			</div>
		</div>
	);
};
