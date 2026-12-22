import type { FC } from "react";
import type { ChallengeProgress } from "../types/challenge.types";
import {
	formatDateRange,
	getChallengePercent,
	getChallengeTitle,
	getUnitLabel,
} from "../utils/challengeProgress";

interface ChallengeItemProps {
	challenge: ChallengeProgress;
	disabled: boolean;
	onRemove: (id: string) => void;
}

export const ChallengeItem: FC<ChallengeItemProps> = ({
	challenge: {
		id,
		type,
		goal,
		target,
		bookTitle,
		startDate,
		endDate,
		progress,
	},
	disabled,
	onRemove,
}) => {
	const percent = getChallengePercent(progress, goal);

	return (
		<li className="flex flex-col gap-1.5">
			<div className="flex justify-between gap-3 text-sm">
				<span className="text-paper">
					{getChallengeTitle(type, goal, target, bookTitle)}
				</span>
				<span className="shrink-0 text-paper-dim">
					{progress.toLocaleString("en-US")} of {goal.toLocaleString("en-US")}
					<span className="sr-only"> {getUnitLabel(type, goal)}</span>
				</span>
			</div>
			<p className="text-xs text-paper-dim">
				{formatDateRange(startDate, endDate)}
			</p>
			<div
				className="h-1.5 rounded-full bg-surface-high"
				role="progressbar"
				aria-valuemin={0}
				aria-valuemax={100}
				aria-valuenow={percent}
			>
				<div
					className="h-full rounded-full bg-amber"
					style={{ width: `${percent}%` }}
				/>
			</div>
			<button
				type="button"
				className="self-start text-xs text-paper-dim underline"
				disabled={disabled}
				onClick={() => onRemove(id)}
			>
				Remove
			</button>
		</li>
	);
};
