import { LayoutList, Rows3 } from "lucide-react";
import { FC } from "react";
import { cn } from "@/lib/utils";
import type { ListView } from "../hooks/useListView";

const OPTIONS: { view: ListView; label: string; icon: typeof Rows3 }[] = [
	{ view: "comfortable", label: "Comfortable", icon: LayoutList },
	{ view: "compact", label: "Compact", icon: Rows3 },
];

interface ViewToggleProps {
	view: ListView;
	onChange: (view: ListView) => void;
}

export const ViewToggle: FC<ViewToggleProps> = ({ view, onChange }) => (
	<div
		role="radiogroup"
		aria-label="List view"
		className="flex rounded-xl p-1 gap-1 bg-surface w-full"
	>
		{OPTIONS.map(({ view: option, label, icon: Icon }) => (
			<button
				key={option}
				type="button"
				role="radio"
				aria-checked={view === option}
				onClick={() => onChange(option)}
				className={cn(
					"flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg font-nunito text-xs font-semibold transition-colors",
					view === option
						? "bg-surface-high text-amber-bright shadow-[0_1px_6px_rgba(0,0,0,0.3)]"
						: "text-paper-dim",
				)}
			>
				<Icon size={15} />
				{label}
			</button>
		))}
	</div>
);
