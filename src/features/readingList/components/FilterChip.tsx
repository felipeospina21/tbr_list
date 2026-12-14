import { FC } from "react";
import { cn } from "@/lib/utils";

interface FilterChipProps {
	label: string;
	count: number;
	selected: boolean;
	onToggle: () => void;
}

export const FilterChip: FC<FilterChipProps> = ({
	label,
	count,
	selected,
	onToggle,
}) => (
	<button
		type="button"
		aria-pressed={selected}
		onClick={onToggle}
		className={cn(
			"inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-nunito text-xs transition-colors active:scale-95",
			selected
				? "border-amber/60 bg-amber-dim text-amber-bright font-semibold"
				: "border-stone text-paper-dim hover:border-stone-light",
		)}
	>
		<span>{label}</span>
		<span className={cn("font-mono", selected ? "" : "text-stone-light")}>
			{count}
		</span>
	</button>
);
