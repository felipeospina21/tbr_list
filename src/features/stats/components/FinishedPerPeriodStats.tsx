import type { FC } from "react";
import type { Bucket } from "../utils/readingActivity";

interface FinishedPerPeriodStatsProps {
	title: string;
	buckets: readonly Bucket[];
}

const BAR_AREA_REM = 5;

export const FinishedPerPeriodStats: FC<FinishedPerPeriodStatsProps> = ({
	title,
	buckets,
}) => {
	const max = Math.max(1, ...buckets.map(({ count }) => count));

	return (
		<section className="flex flex-col gap-3">
			<h3 className="font-serif text-lg text-paper">{title}</h3>
			<ul className="flex gap-1.5">
				{buckets.map(({ label, count }) => (
					<li
						key={label}
						className="flex min-w-0 flex-1 flex-col items-center gap-1"
					>
						<span className="text-[10px] text-paper-dim">{count || ""}</span>
						<div
							className="flex w-full items-end"
							style={{ height: `${BAR_AREA_REM}rem` }}
						>
							<div
								className="w-full rounded-sm bg-amber"
								style={{
									height: `${(count / max) * 100}%`,
									minHeight: count ? "0.25rem" : "0.125rem",
									opacity: count ? 1 : 0.25,
								}}
							/>
						</div>
						<span className="text-[10px] text-paper-dim">{label}</span>
					</li>
				))}
			</ul>
		</section>
	);
};
