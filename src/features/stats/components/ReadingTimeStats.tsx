import type { FC } from "react";
import type { ReadingTime } from "../utils/readingActivity";

const days = (count: number) => `${count} ${count === 1 ? "day" : "days"}`;

interface ReadingTimeStatsProps {
	readingTime: ReadingTime | null;
}

export const ReadingTimeStats: FC<ReadingTimeStatsProps> = ({
	readingTime,
}) => (
	<section className="flex flex-col gap-3">
		<h3 className="font-serif text-lg text-paper">Time per book</h3>
		{readingTime === null ? (
			<p className="text-sm text-paper-dim">
				Shown for books you move from Reading to Finished.
			</p>
		) : (
			<dl className="flex flex-col gap-2 text-sm">
				<div className="flex justify-between gap-3">
					<dt className="text-paper-dim">Average</dt>
					<dd className="text-paper">{days(readingTime.averageDays)}</dd>
				</div>
				<div className="flex justify-between gap-3">
					<dt className="shrink-0 text-paper-dim">Fastest</dt>
					<dd className="truncate text-paper">
						{readingTime.fastest.title} · {days(readingTime.fastest.days)}
					</dd>
				</div>
				<div className="flex justify-between gap-3">
					<dt className="shrink-0 text-paper-dim">Slowest</dt>
					<dd className="truncate text-paper">
						{readingTime.slowest.title} · {days(readingTime.slowest.days)}
					</dd>
				</div>
			</dl>
		)}
	</section>
);
