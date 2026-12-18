import { type FC, useState } from "react";
import { DateCalendar } from "@/features/stats/components/DateCalendar";
import { fromDateInput } from "@/features/stats/utils/dateInput";

const QUESTIONS = {
	reading: "When did you start it?",
	finished: "When did you finish it?",
	did_not_finish: "When did you stop?",
} as const;

export type DatedTarget = keyof typeof QUESTIONS;

export function isDatedTarget(type: string): type is DatedTarget {
	return type in QUESTIONS;
}

const buttonClass =
	"w-full rounded-xl border-[1px_solid_var(--color-stone)] bg-surface-raised px-3 py-3 text-left text-sm font-nunito font-semibold text-paper disabled:opacity-60";

interface MoveDatePromptProps {
	target: DatedTarget;
	disabled: boolean;
	/** An ISO date, or undefined for today. */
	onConfirm: (date?: string) => void;
	onBack: () => void;
}

/** Asks for the date a book was started, finished or dropped before moving it. */
export const MoveDatePrompt: FC<MoveDatePromptProps> = ({
	target,
	disabled,
	onConfirm,
	onBack,
}) => {
	const [isPicking, setIsPicking] = useState(false);
	const [picked, setPicked] = useState("");

	return (
		<div className="flex flex-col gap-2">
			<p className="text-sm font-nunito text-paper-dim">{QUESTIONS[target]}</p>

			<button
				type="button"
				className={buttonClass}
				disabled={disabled}
				onClick={() => onConfirm()}
			>
				Today
			</button>

			{isPicking ? (
				<>
					<DateCalendar
						label="Date"
						value={picked}
						onChange={setPicked}
						defaultOpen
					/>
					<button
						type="button"
						className={`${buttonClass} bg-amber text-night`}
						disabled={disabled || !picked}
						onClick={() => onConfirm(fromDateInput(picked) ?? undefined)}
					>
						Move with this date
					</button>
				</>
			) : (
				<button
					type="button"
					className={buttonClass}
					disabled={disabled}
					onClick={() => setIsPicking(true)}
				>
					Pick a date
				</button>
			)}

			<button
				type="button"
				className="px-3 py-2 text-left text-xs text-paper-dim"
				onClick={onBack}
			>
				Back
			</button>
		</div>
	);
};
