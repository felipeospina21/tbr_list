import { cn } from "@/lib/utils";

interface ChipsProps<T extends string> {
	label: string;
	options: readonly T[];
	labels: Record<T, string>;
	value: T | null;
	onChange: (value: T) => void;
}

export function Chips<T extends string>({
	label,
	options,
	labels,
	value,
	onChange,
}: ChipsProps<T>) {
	return (
		<fieldset className="flex flex-col gap-2">
			<legend className="mb-1 text-xs text-paper-dim">{label}</legend>
			<div className="flex flex-wrap gap-2">
				{options.map((option) => (
					<button
						key={option}
						type="button"
						aria-pressed={value === option}
						onClick={() => onChange(option)}
						className={cn(
							"min-h-9 rounded-full border px-3 py-1.5 text-xs transition-colors active:scale-95",
							value === option
								? "border-amber/60 bg-amber-dim font-semibold text-amber-bright"
								: "border-stone text-paper-dim hover:border-stone-light",
						)}
					>
						{labels[option]}
					</button>
				))}
			</div>
		</fieldset>
	);
}
