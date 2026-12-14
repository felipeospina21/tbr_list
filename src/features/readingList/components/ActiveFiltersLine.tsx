import { X } from "lucide-react";
import { FC } from "react";

interface ActiveFiltersLineProps {
	labels: string[];
	matching: number;
	total: number;
	onOpen: () => void;
	onClear: () => void;
}

/** One quiet line under the shelves, shown only while filters are on. */
export const ActiveFiltersLine: FC<ActiveFiltersLineProps> = ({
	labels,
	matching,
	total,
	onOpen,
	onClear,
}) => (
	<div className="flex items-center gap-2 pt-3 font-nunito text-xs">
		<button
			type="button"
			onClick={onOpen}
			className="flex-1 min-w-0 text-left truncate text-paper-dim"
		>
			<span className="text-amber-bright">{labels.join(" · ")}</span>
			<span className="text-stone-light">
				{" "}
				· {matching} of {total} books
			</span>
		</button>
		<button
			type="button"
			onClick={onClear}
			aria-label="Clear filters"
			className="p-1 text-stone-light hover:text-paper transition-colors"
		>
			<X size={14} />
		</button>
	</div>
);
