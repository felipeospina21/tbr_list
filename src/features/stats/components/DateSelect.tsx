"use client";
import { type FC, useState } from "react";
import { MONTH_LABELS } from "../utils/readingActivity";

const YEARS_BACK = 30;

const selectClass =
	"min-w-0 rounded-lg border border-stone bg-surface px-2 py-2 text-sm text-paper [color-scheme:dark]";

const pad = (value: number) => String(value).padStart(2, "0");

function daysInMonth(year: number, month: number) {
	return new Date(year, month, 0).getDate();
}

type Parts = { day: string; month: string; year: string };

function splitDate(value: string): Parts {
	const [year = "", month = "", day = ""] = value.split("-");
	return { year, month, day };
}

interface DateSelectProps {
	label: string;
	/** `YYYY-MM-DD`, or empty when no date is set. */
	value: string;
	onChange: (value: string) => void;
}

/**
 * Day, month and year pickers. Unlike `<input type="date">`, the order and
 * names do not depend on the device's language.
 */
export const DateSelect: FC<DateSelectProps> = ({ label, value, onChange }) => {
	const [parts, setParts] = useState(() => splitDate(value));

	const thisYear = new Date().getFullYear();
	const years = Array.from({ length: YEARS_BACK + 1 }, (_, i) => thisYear - i);
	const savedYear = Number(parts.year);
	if (savedYear && !years.includes(savedYear)) years.push(savedYear);

	const update = (change: Partial<Parts>) => {
		const next = { ...parts, ...change };

		// Keep the day valid when the month or year changes (31 Jan -> Feb).
		if (next.day && next.month && next.year) {
			const last = daysInMonth(Number(next.year), Number(next.month));
			if (Number(next.day) > last) next.day = pad(last);
		}

		setParts(next);
		onChange(
			next.day && next.month && next.year
				? `${next.year}-${next.month}-${next.day}`
				: "",
		);
	};

	const dayCount =
		parts.month && parts.year
			? daysInMonth(Number(parts.year), Number(parts.month))
			: 31;

	return (
		<fieldset className="flex flex-col gap-1">
			<legend className="mb-1 text-xs text-paper-dim">{label}</legend>
			<div className="grid grid-cols-[1fr_1.4fr_1.2fr] gap-2">
				<select
					aria-label={`${label} day`}
					className={selectClass}
					value={parts.day}
					onChange={(event) => update({ day: event.target.value })}
				>
					<option value="">Day</option>
					{Array.from({ length: dayCount }, (_, i) => (
						<option key={i + 1} value={pad(i + 1)}>
							{i + 1}
						</option>
					))}
				</select>
				<select
					aria-label={`${label} month`}
					className={selectClass}
					value={parts.month}
					onChange={(event) => update({ month: event.target.value })}
				>
					<option value="">Month</option>
					{MONTH_LABELS.map((name, i) => (
						<option key={name} value={pad(i + 1)}>
							{name}
						</option>
					))}
				</select>
				<select
					aria-label={`${label} year`}
					className={selectClass}
					value={parts.year}
					onChange={(event) => update({ year: event.target.value })}
				>
					<option value="">Year</option>
					{years.map((year) => (
						<option key={year} value={String(year)}>
							{year}
						</option>
					))}
				</select>
			</div>
		</fieldset>
	);
};
