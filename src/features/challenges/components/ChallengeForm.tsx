"use client";
import { type FC, type FormEvent, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useFetchLibraryStats } from "@/features/stats/api/useFetchLibraryStats";
import { useCreateChallenge } from "../api/useCreateChallenge";
import { useSeriesChallengeOptions } from "../hooks/useSeriesChallengeOptions";
import { useStartSeriesChallenge } from "../hooks/useStartSeriesChallenge";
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
import { Chips } from "./Chips";
import { SeriesPicker } from "./SeriesPicker";

const GOAL_LABELS: Record<ChallengeType, string> = {
	books: "Books to finish",
	pages: "Pages to read",
	genre: "Books to finish",
	mood: "Books to finish",
	series: "Books to finish",
	author: "Books to finish",
};

const TARGET_LABELS: Partial<Record<ChallengeType, string>> = {
	genre: "Genre",
	mood: "Mood",
	author: "Author",
};

export const ChallengeForm: FC = () => {
	const [type, setType] = useState<ChallengeType | null>(null);
	const [goal, setGoal] = useState("");
	const [target, setTarget] = useState("");
	const [bookId, setBookId] = useState<string | null>(null);
	const [period, setPeriod] = useState<ChallengePeriod>("year");
	const [startDate, setStartDate] = useState("");
	const [endDate, setEndDate] = useState("");
	const [error, setError] = useState<string | null>(null);
	const { mutate, isPending: isCreating } = useCreateChallenge();
	const startSeries = useStartSeriesChallenge();
	const { lists } = useFetchLibraryStats();
	const seriesOptions = useSeriesChallengeOptions(
		type === "series" ? lists : null,
		target,
	);
	const isPending = isCreating || startSeries.isPending;
	const seriesLoading = type === "series" && seriesOptions.status === "loading";

	const reset = () => {
		setType(null);
		setGoal("");
		setTarget("");
		setBookId(null);
		setPeriod("year");
		setStartDate("");
		setEndDate("");
		setError(null);
	};

	const onSubmit = (event: FormEvent) => {
		event.preventDefault();
		if (!type) return;

		const isSeries = type === "series";
		const parsedGoal = Number(goal);
		if (!isSeries && (!Number.isInteger(parsedGoal) || parsedGoal < 1)) {
			setError("Enter a goal of 1 or more.");
			return;
		}
		if (isSeries && !target) {
			setError("Pick a series.");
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
		const payload = {
			type,
			period,
			...(isSeries ? {} : { goal: parsedGoal }),
			target: needsTarget(type) ? target.trim() : undefined,
			...(period === "custom" ? { startDate, endDate } : {}),
		};

		if (isSeries) {
			const picked = seriesOptions.candidates.find(
				(book) => book.key === bookId,
			);
			const { seriesId } = seriesOptions;
			const toAdd = picked
				? picked.listedId === null
					? [picked]
					: []
				: seriesOptions.missing;
			if (toAdd.length > 0 && seriesId === null) {
				setError("Could not save it.");
				return;
			}
			startSeries.mutate(
				{
					challenge: { ...payload, bookId: picked?.listedId ?? undefined },
					seriesId: seriesId ?? 0,
					seriesName: seriesOptions.seriesName,
					language: seriesOptions.language,
					toAdd,
					pickedPosition: picked?.position,
				},
				{
					onSuccess: reset,
					onError: (err) => setError(err.message),
				},
			);
			return;
		}

		mutate(payload, {
			onSuccess: reset,
			onError: () => setError("Could not save it."),
		});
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
					{type === "series" ? (
						<SeriesPicker
							lists={lists}
							series={target}
							bookId={bookId}
							options={seriesOptions}
							onChange={(nextSeries, nextBookId) => {
								setTarget(nextSeries);
								setBookId(nextBookId);
							}}
						/>
					) : (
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
					)}
					{needsTarget(type) && type !== "series" && (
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
					<Button
						type="submit"
						variant="accent"
						disabled={isPending || seriesLoading}
					>
						{startSeries.isPending ? "Adding books..." : "Start challenge"}
					</Button>
				</>
			)}
		</form>
	);
};
