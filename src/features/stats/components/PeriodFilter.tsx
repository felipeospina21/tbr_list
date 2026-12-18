import type { FC } from "react";
import { cn } from "@/lib/utils";
import { ALL_TIME, MONTH_LABELS, type Period } from "../utils/readingActivity";

interface ChipProps {
	label: string;
	active: boolean;
	onClick: () => void;
}

const Chip: FC<ChipProps> = ({ label, active, onClick }) => (
	<button
		type="button"
		aria-pressed={active}
		onClick={onClick}
		className={cn(
			"shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-all active:scale-95",
			active ? "bg-amber-dim text-amber-bright" : "bg-surface text-paper-dim",
		)}
	>
		{label}
	</button>
);

interface PeriodFilterProps {
	years: readonly number[];
	period: Period;
	onChange: (period: Period) => void;
}

export const PeriodFilter: FC<PeriodFilterProps> = ({
	years,
	period,
	onChange,
}) => (
	<div className="flex flex-col gap-2">
		<div className="flex gap-2 overflow-x-auto">
			<Chip
				label="All time"
				active={period.year === null}
				onClick={() => onChange(ALL_TIME)}
			/>
			{years.map((year) => (
				<Chip
					key={year}
					label={String(year)}
					active={period.year === year}
					onClick={() => onChange({ year, month: null })}
				/>
			))}
		</div>
		{period.year !== null && (
			<div className="flex gap-2 overflow-x-auto">
				<Chip
					label="Whole year"
					active={period.month === null}
					onClick={() => onChange({ year: period.year, month: null })}
				/>
				{MONTH_LABELS.map((label, month) => (
					<Chip
						key={label}
						label={label}
						active={period.month === month}
						onClick={() => onChange({ year: period.year, month })}
					/>
				))}
			</div>
		)}
	</div>
);
