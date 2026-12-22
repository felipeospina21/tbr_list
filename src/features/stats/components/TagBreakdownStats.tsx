import type { FC } from "react";
import type { TagShare } from "../utils/libraryStats";
import { TopItemsList } from "./TopItemsList";

interface TagBreakdownStatsProps {
	title: string;
	tags: readonly TagShare[];
	emptyText: string;
}

export const TagBreakdownStats: FC<TagBreakdownStatsProps> = ({
	title,
	tags,
	emptyText,
}) => {
	const max = tags[0]?.count ?? 1;

	return (
		<section className="flex flex-col gap-3">
			<h3 className="font-serif text-lg text-paper">{title}</h3>
			{tags.length === 0 ? (
				<p className="text-sm text-paper-dim">{emptyText}</p>
			) : (
				<TopItemsList
					items={tags}
					getKey={(tag) => tag.label}
					renderItem={({ label, count }) => (
						<>
							<div className="flex justify-between text-sm">
								<span className="capitalize text-paper">{label}</span>
								<span className="text-paper-dim">{count}</span>
							</div>
							<div className="h-1.5 rounded-full bg-surface-high">
								<div
									className="h-full rounded-full bg-amber"
									style={{ width: `${(count / max) * 100}%` }}
								/>
							</div>
						</>
					)}
				/>
			)}
		</section>
	);
};
