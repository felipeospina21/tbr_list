import type { FC } from "react";
import { DateCalendar } from "@/features/stats/components/DateCalendar";
import { type ListFilters, setFinishedBound } from "../utils/listFilters";

interface FinishedRangePickerProps {
	filters: ListFilters;
	onChange: (filters: ListFilters) => void;
}

/** Optional From / To dates; each calendar opens on demand. */
export const FinishedRangePicker: FC<FinishedRangePickerProps> = ({
	filters,
	onChange,
}) => (
	<div className="flex w-full flex-col gap-2">
		<DateCalendar
			label="From"
			value={filters.finishedFrom ?? ""}
			onChange={(value) =>
				onChange(setFinishedBound(filters, "finishedFrom", value || null))
			}
		/>
		<DateCalendar
			label="To"
			value={filters.finishedTo ?? ""}
			onChange={(value) =>
				onChange(setFinishedBound(filters, "finishedTo", value || null))
			}
		/>
	</div>
);
