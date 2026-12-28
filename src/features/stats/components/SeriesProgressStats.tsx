import type { FC } from "react";
import type { SeriesProgress } from "../utils/seriesProgress";
import { SeriesProgressDrawer } from "./SeriesProgressDrawer";
import { TopItemsList } from "./TopItemsList";

interface SeriesProgressStatsProps {
	series: readonly SeriesProgress[];
}

export const SeriesProgressStats: FC<SeriesProgressStatsProps> = ({
	series,
}) => (
	<section className="flex flex-col gap-3">
		<h3 className="font-serif text-lg text-paper">Series progress</h3>
		{series.length === 0 ? (
			<p className="text-sm text-paper-dim">No series started yet.</p>
		) : (
			<TopItemsList
				items={series}
				getKey={(item) => item.key}
				renderItem={({ name, finished, total, books }) => (
					<>
						<SeriesProgressDrawer
							name={name}
							finished={finished}
							total={total}
							books={books}
						/>
						<div className="h-1.5 rounded-full bg-surface-high">
							<div
								className="h-full rounded-full bg-amber"
								style={{ width: `${(finished / total) * 100}%` }}
							/>
						</div>
					</>
				)}
			/>
		)}
	</section>
);
