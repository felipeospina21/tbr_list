"use client";
import { type FC, useMemo } from "react";
import { Loader } from "@/components/layout/Loader";
import { useDeleteChallenge } from "../api/useDeleteChallenge";
import { useFetchReadingChallenges } from "../api/useFetchReadingChallenges";
import { getChallengeStatus } from "../utils/challengeProgress";
import { ChallengeForm } from "./ChallengeForm";
import { ChallengeGroup } from "./ChallengeGroup";

export const ChallengesSection: FC = () => {
	const { data: challenges } = useFetchReadingChallenges();
	const { mutate: remove, isPending } = useDeleteChallenge();

	const groups = useMemo(() => {
		const now = new Date();
		const byStatus = { active: [], completed: [], past: [] } as Record<
			"active" | "completed" | "past",
			NonNullable<typeof challenges>
		>;
		for (const challenge of challenges ?? []) {
			byStatus[getChallengeStatus({ ...challenge }, now)].push(challenge);
		}
		return byStatus;
	}, [challenges]);

	if (!challenges) return <Loader />;

	return (
		<div className="flex flex-col gap-8 px-3 pt-4 lg:max-w-xl">
			<h1 className="font-serif text-xl text-paper">Reading challenges</h1>
			{challenges.length === 0 && (
				<p className="text-sm text-paper-dim">
					Set a goal for a week, a month, a year or any stretch you choose.
				</p>
			)}
			<ChallengeGroup
				title="Active"
				challenges={groups.active}
				disabled={isPending}
				onRemove={remove}
			/>
			<ChallengeGroup
				title="Completed"
				challenges={groups.completed}
				disabled={isPending}
				onRemove={remove}
			/>
			<ChallengeGroup
				title="Past"
				challenges={groups.past}
				disabled={isPending}
				onRemove={remove}
			/>
			<ChallengeForm />
		</div>
	);
};
