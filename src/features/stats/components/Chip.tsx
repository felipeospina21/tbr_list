import type { FC } from "react";
import { cn } from "@/lib/utils";

interface ChipProps {
	label: string;
	active: boolean;
	onClick: () => void;
}

export const Chip: FC<ChipProps> = ({ label, active, onClick }) => (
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
