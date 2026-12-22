import type { FC } from "react";
import type { ChallengeProgress } from "../types/challenge.types";
import { ChallengeItem } from "./ChallengeItem";

interface ChallengeGroupProps {
	title: string;
	challenges: readonly ChallengeProgress[];
	disabled: boolean;
	onRemove: (id: string) => void;
}

export const ChallengeGroup: FC<ChallengeGroupProps> = ({
	title,
	challenges,
	disabled,
	onRemove,
}) => {
	if (challenges.length === 0) return null;

	return (
		<section className="flex flex-col gap-3">
			<h2 className="font-serif text-lg text-paper">{title}</h2>
			<ul className="flex flex-col gap-5">
				{challenges.map((challenge) => (
					<ChallengeItem
						key={challenge.id}
						challenge={challenge}
						disabled={disabled}
						onRemove={onRemove}
					/>
				))}
			</ul>
		</section>
	);
};
