"use client";
import { type FC, type FormEvent, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useCreateChallenge } from "../api/useCreateChallenge";

export const ChallengeForm: FC = () => {
	const [goal, setGoal] = useState("");
	const [genre, setGenre] = useState("");
	const { mutate, isPending } = useCreateChallenge();

	const onSubmit = (event: FormEvent) => {
		event.preventDefault();
		const parsedGoal = Number(goal);
		if (!Number.isInteger(parsedGoal) || parsedGoal < 1) return;

		mutate(
			{ year: new Date().getFullYear(), goal: parsedGoal, genre },
			{
				onSuccess: () => {
					setGoal("");
					setGenre("");
				},
			},
		);
	};

	return (
		<form onSubmit={onSubmit} className="flex flex-col gap-2">
			<div className="flex gap-2">
				<Input
					type="number"
					inputMode="numeric"
					min={1}
					max={1000}
					placeholder="Books this year"
					aria-label="Books to finish this year"
					value={goal}
					onChange={(event) => setGoal(event.target.value)}
					required
				/>
				<Input
					placeholder="Genre (optional)"
					aria-label="Genre (optional)"
					maxLength={60}
					value={genre}
					onChange={(event) => setGenre(event.target.value)}
				/>
			</div>
			<Button type="submit" size="sm" disabled={isPending}>
				Start challenge
			</Button>
		</form>
	);
};
