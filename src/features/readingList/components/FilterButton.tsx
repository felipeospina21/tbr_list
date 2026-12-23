import { SlidersHorizontal } from "lucide-react";
import { FC } from "react";
import { cn } from "@/lib/utils";

interface FilterButtonProps {
	activeCount: number;
	onClick: () => void;
}

export const FilterButton: FC<FilterButtonProps> = ({
	activeCount,
	onClick,
}) => (
	<button
		type="button"
		onClick={onClick}
		aria-label={
			activeCount > 0
				? `View and filter (${activeCount} active)`
				: "View and filter"
		}
		className={cn(
			"relative shrink-0 flex items-center justify-center w-10 rounded-xl bg-surface transition-colors active:scale-95",
			activeCount > 0 ? "text-amber-bright" : "text-paper-dim",
		)}
	>
		<SlidersHorizontal size={16} />
		{activeCount > 0 && (
			<span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-amber-bright" />
		)}
	</button>
);
