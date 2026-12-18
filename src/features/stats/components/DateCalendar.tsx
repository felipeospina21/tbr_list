"use client";
import {
	ChevronLeft,
	ChevronRight,
	ChevronsLeft,
	ChevronsRight,
} from "lucide-react";
import { type FC, useState } from "react";
import { cn } from "@/lib/utils";
import { fromDateInput, toDateInput } from "../utils/dateInput";
import { formatDate } from "../utils/formatDate";
import { getMonthGrid } from "../utils/monthGrid";
import { MONTH_LABELS } from "../utils/readingActivity";

// Monday first, and the same letters on every device.
const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

const pad = (value: number) => String(value).padStart(2, "0");

const navButton =
	"flex size-9 items-center justify-center rounded-lg text-paper-dim disabled:opacity-30";

interface DateCalendarProps {
	label: string;
	/** `YYYY-MM-DD`, or empty when no date is set. */
	value: string;
	onChange: (value: string) => void;
	/** Show the calendar right away instead of only the date button. */
	defaultOpen?: boolean;
}

/**
 * A date picker with a month calendar. Unlike `<input type="date">`, the
 * layout and month names do not depend on the device's language. Days after
 * today are disabled.
 */
export const DateCalendar: FC<DateCalendarProps> = ({
	label,
	value,
	onChange,
	defaultOpen = false,
}) => {
	const now = new Date();
	const selected = value ? new Date(fromDateInput(value) ?? "") : null;
	const todayValue = toDateInput(now.toISOString());

	const [isOpen, setIsOpen] = useState(defaultOpen);
	const [view, setView] = useState(() => {
		const start = selected ?? now;
		return { year: start.getFullYear(), month: start.getMonth() };
	});

	const viewIndex = view.year * 12 + view.month;
	const lastIndex = now.getFullYear() * 12 + now.getMonth();

	const goTo = (months: number) => {
		const index = Math.min(viewIndex + months, lastIndex);
		setView({ year: Math.floor(index / 12), month: index % 12 });
	};

	return (
		<div className="flex flex-col gap-1">
			<span className="text-xs text-paper-dim">{label}</span>
			<button
				type="button"
				aria-expanded={isOpen}
				onClick={() => setIsOpen((open) => !open)}
				className="rounded-lg border border-stone bg-surface px-3 py-2 text-left text-sm text-paper"
			>
				{selected ? formatDate(selected) : "Pick a date"}
			</button>

			{isOpen && (
				<div className="flex flex-col gap-2 rounded-lg bg-surface p-2">
					<div className="flex items-center justify-between">
						<div className="flex">
							<button
								type="button"
								aria-label="Previous year"
								className={navButton}
								onClick={() => goTo(-12)}
							>
								<ChevronsLeft size={16} />
							</button>
							<button
								type="button"
								aria-label="Previous month"
								className={navButton}
								onClick={() => goTo(-1)}
							>
								<ChevronLeft size={16} />
							</button>
						</div>
						<span className="text-sm text-paper">
							{MONTH_LABELS[view.month]} {view.year}
						</span>
						<div className="flex">
							<button
								type="button"
								aria-label="Next month"
								className={navButton}
								disabled={viewIndex >= lastIndex}
								onClick={() => goTo(1)}
							>
								<ChevronRight size={16} />
							</button>
							<button
								type="button"
								aria-label="Next year"
								className={navButton}
								disabled={viewIndex >= lastIndex}
								onClick={() => goTo(12)}
							>
								<ChevronsRight size={16} />
							</button>
						</div>
					</div>

					<div className="grid grid-cols-7 text-center text-[10px] text-paper-dim">
						{WEEKDAYS.map((day, i) => (
							<span key={`${day}-${i}`}>{day}</span>
						))}
					</div>

					<div className="grid grid-cols-7 gap-y-1">
						{getMonthGrid(view.year, view.month)
							.flat()
							.map((day, i) => {
								if (day === null) return <span key={`blank-${i}`} />;

								const dayValue = `${view.year}-${pad(view.month + 1)}-${pad(day)}`;
								const isSelected = dayValue === value;

								return (
									<button
										key={dayValue}
										type="button"
										disabled={dayValue > todayValue}
										aria-pressed={isSelected}
										className={cn(
											"mx-auto size-9 rounded-full text-sm disabled:opacity-30",
											isSelected
												? "bg-amber font-semibold text-night"
												: "text-paper",
											dayValue === todayValue && !isSelected
												? "ring-1 ring-amber"
												: null,
										)}
										onClick={() => {
											onChange(dayValue);
											setIsOpen(false);
										}}
									>
										{day}
									</button>
								);
							})}
					</div>

					{value && (
						<button
							type="button"
							className="self-start px-2 py-1 text-xs text-paper-dim"
							onClick={() => {
								onChange("");
								setIsOpen(false);
							}}
						>
							Clear date
						</button>
					)}
				</div>
			)}
		</div>
	);
};
