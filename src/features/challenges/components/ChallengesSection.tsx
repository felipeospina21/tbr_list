"use client";
import type { FC } from "react";
import { useDeleteChallenge } from "../api/useDeleteChallenge";
import { useFetchReadingChallenges } from "../api/useFetchReadingChallenges";
import { getChallengePercent } from "../utils/challengeProgress";
import { ChallengeForm } from "./ChallengeForm";

export const ChallengesSection: FC = () => {
	const { data: challenges } = useFetchReadingChallenges();
	const { mutate: remove, isPending } = useDeleteChallenge();

	if (!challenges) return null;

	return (
		<section className="flex flex-col gap-3">
			<h2 className="font-serif text-lg text-paper">Reading challenges</h2>
			{challenges.length === 0 && (
				<p className="text-sm text-paper-dim">
					Set a goal for how many books to finish this year.
				</p>
			)}
			<ul className="flex flex-col gap-3">
				{challenges.map(({ id, year, goal, genre, finished }) => (
					<li key={id} className="flex flex-col gap-1">
						<div className="flex justify-between gap-3 text-sm">
							<span className="truncate text-paper">
								{year}
								{genre ? ` · ${genre}` : ""}
							</span>
							<span className="shrink-0 text-paper-dim">
								{finished} of {goal}
							</span>
						</div>
						<div
							className="h-1.5 rounded-full bg-surface-high"
							role="progressbar"
							aria-valuemin={0}
							aria-valuemax={100}
							aria-valuenow={getChallengePercent(finished, goal)}
						>
							<div
								className="h-full rounded-full bg-amber"
								style={{ width: `${getChallengePercent(finished, goal)}%` }}
							/>
						</div>
						<button
							type="button"
							className="self-start text-xs text-paper-dim underline"
							disabled={isPending}
							onClick={() => remove(id)}
						>
							Remove
						</button>
					</li>
				))}
			</ul>
			<ChallengeForm />
		</section>
	);
};
