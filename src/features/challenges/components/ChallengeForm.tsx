"use client";
import { type FC, type FormEvent, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/utils";
import { useCreateChallenge } from "../api/useCreateChallenge";
import {
	CHALLENGE_PERIODS,
	CHALLENGE_TYPES,
	type ChallengePeriod,
	type ChallengeType,
} from "../types/challenge.types";
import {
	needsTarget,
	PERIOD_LABELS,
	TYPE_LABELS,
	validateRange,
} from "../utils/challengeProgress";

const GOAL_LABELS: Record<ChallengeType, string> = {
	books: "Books to finish",
	pages: "Pages to read",
	genre: "Books to finish",
	mood: "Books to finish",
	series: "Series to finish",
	author: "Books to finish",
};

const TARGET_LABELS: Partial<Record<ChallengeType, string>> = {
	genre: "Genre",
	mood: "Mood",
	author: "Author",
};

interface ChipsProps<T extends string> {
	label: string;
	options: readonly T[];
	labels: Record<T, string>;
	value: T | null;
	onChange: (value: T) => void;
}

function Chips<T extends string>({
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

export const ChallengeForm: FC = () => {
	const [type, setType] = useState<ChallengeType | null>(null);
	const [goal, setGoal] = useState("");
	const [target, setTarget] = useState("");
	const [period, setPeriod] = useState<ChallengePeriod>("year");
	const [startDate, setStartDate] = useState("");
	const [endDate, setEndDate] = useState("");
	const [error, setError] = useState<string | null>(null);
	const { mutate, isPending } = useCreateChallenge();

	const reset = () => {
		setType(null);
		setGoal("");
		setTarget("");
		setPeriod("year");
		setStartDate("");
		setEndDate("");
		setError(null);
	};

	const onSubmit = (event: FormEvent) => {
		event.preventDefault();
		if (!type) return;

		const parsedGoal = Number(goal);
		if (!Number.isInteger(parsedGoal) || parsedGoal < 1) {
			setError("Enter a goal of 1 or more.");
			return;
		}
		if (needsTarget(type) && !target.trim()) {
			setError(`Enter a ${TARGET_LABELS[type]?.toLowerCase()}.`);
			return;
		}
		const rangeError =
			period === "custom" ? validateRange(startDate, endDate) : null;
		if (rangeError) {
			setError(rangeError);
			return;
		}

		setError(null);
		mutate(
			{
				type,
				period,
				goal: parsedGoal,
				target: needsTarget(type) ? target.trim() : undefined,
				...(period === "custom" ? { startDate, endDate } : {}),
			},
			{ onSuccess: reset, onError: () => setError("Could not save it.") },
		);
	};

	return (
		<form onSubmit={onSubmit} className="flex flex-col gap-4">
			<h2 className="font-serif text-lg text-paper">New challenge</h2>
			<Chips
				label="What to track"
				options={CHALLENGE_TYPES}
				labels={TYPE_LABELS}
				value={type}
				onChange={setType}
			/>
			{type && (
				<>
					<Input
						type="number"
						inputMode="numeric"
						min={1}
						max={100000}
						placeholder={GOAL_LABELS[type]}
						aria-label={GOAL_LABELS[type]}
						value={goal}
						onChange={(event) => setGoal(event.target.value)}
						required
					/>
					{needsTarget(type) && (
						<Input
							placeholder={TARGET_LABELS[type]}
							aria-label={TARGET_LABELS[type]}
							maxLength={80}
							value={target}
							onChange={(event) => setTarget(event.target.value)}
							required
						/>
					)}
					<Chips
						label="Period"
						options={CHALLENGE_PERIODS}
						labels={PERIOD_LABELS}
						value={period}
						onChange={setPeriod}
					/>
					{period === "custom" && (
						<div className="flex gap-2">
							<Input
								type="date"
								aria-label="Start date"
								value={startDate}
								onChange={(event) => setStartDate(event.target.value)}
								required
							/>
							<Input
								type="date"
								aria-label="End date"
								min={startDate || undefined}
								value={endDate}
								onChange={(event) => setEndDate(event.target.value)}
								required
							/>
						</div>
					)}
					{error && (
						<p role="alert" className="text-sm text-amber-bright">
							{error}
						</p>
					)}
					<Button type="submit" size="sm" disabled={isPending}>
						Start challenge
					</Button>
				</>
			)}
		</form>
	);
};
