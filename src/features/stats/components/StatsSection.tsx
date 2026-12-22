"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Loader } from "@/components/layout/Loader";
import { ChallengesSection } from "@/features/challenges/components/ChallengesSection";
import { useFetchLibraryStats } from "../api/useFetchLibraryStats";
import { useFetchReadingActivity } from "../api/useFetchReadingActivity";
import {
	getGenreBreakdown,
	getMoodBreakdown,
	sumPages,
} from "../utils/libraryStats";
import {
	ALL_TIME,
	filterByPeriod,
	getFinishedBuckets,
	getMonthStreaks,
	getProgressByBook,
	getReadingTime,
	getStartDates,
	getYears,
	joinFinishedBooks,
	type Period,
} from "../utils/readingActivity";
import { buildSeriesProgress } from "../utils/seriesProgress";
import { CurrentlyReadingStats } from "./CurrentlyReadingStats";
import { FinishedPerPeriodStats } from "./FinishedPerPeriodStats";
import { PeriodFilter } from "./PeriodFilter";
import { ReadingTimeStats } from "./ReadingTimeStats";
import { SeriesProgressStats } from "./SeriesProgressStats";
import { StatsTotals } from "./StatsTotals";
import { TagBreakdownStats } from "./TagBreakdownStats";

export const StatsSection = () => {
	const { lists, stats } = useFetchLibraryStats();
	const activity = useFetchReadingActivity().data;
	const [period, setPeriod] = useState<Period>(ALL_TIME);

	const dated = useMemo(
		() =>
			lists && activity ? joinFinishedBooks(lists.finished, activity) : [],
		[lists, activity],
	);

	if (!lists || !stats || !activity) return <Loader />;

	if (stats.total === 0) {
		return (
			<p className="px-3 py-6 text-sm text-paper-dim">
				Add some books and your stats will show up here.
			</p>
		);
	}

	// All time includes finished books saved before dates were recorded.
	const inPeriod =
		period.year === null
			? lists.finished
			: filterByPeriod(dated, period).map(({ book }) => book);
	const datedInPeriod = filterByPeriod(dated, period);
	const years = getYears(dated);
	const streaks = getMonthStreaks(dated);
	const buckets = getFinishedBuckets(dated, period);

	return (
		<div className="flex flex-col gap-10 px-3 pt-4 lg:max-w-xl">
			<div className="flex flex-col gap-8">
				<StatsTotals
					items={[
						{ label: "Books in your library", value: stats.total },
						{ label: "To read", value: stats.counts.to_be_read },
						{ label: "Pages waiting in TBR", value: stats.queuePages },
						{ label: "Did not finish", value: stats.counts.did_not_finish },
					]}
				/>
				<CurrentlyReadingStats
					books={lists.reading}
					startDates={getStartDates(activity)}
					progress={getProgressByBook(activity)}
				/>
				<ChallengesSection />
				<SeriesProgressStats series={buildSeriesProgress(lists)} />
			</div>

			<div className="flex flex-col gap-8">
				<h2 className="font-serif text-xl text-paper">Finished books</h2>
				<StatsTotals
					items={[
						{ label: "Current streak (months)", value: streaks.current },
						{ label: "Longest streak (months)", value: streaks.longest },
					]}
				/>
				{years.length > 0 && (
					<Link
						href={`/reading-app/year-in-review/${period.year ?? years[0]}`}
						className="text-sm font-semibold text-amber-bright"
					>
						See your {period.year ?? years[0]} in review
					</Link>
				)}
				<PeriodFilter years={years} period={period} onChange={setPeriod} />
				<StatsTotals
					items={[
						{ label: "Books finished", value: inPeriod.length },
						{ label: "Pages read", value: sumPages(inPeriod) },
					]}
				/>
				{buckets.length > 0 && (
					<FinishedPerPeriodStats
						title={period.year === null ? "Per year" : "Per month"}
						buckets={buckets}
					/>
				)}
				<ReadingTimeStats readingTime={getReadingTime(datedInPeriod)} />
				<TagBreakdownStats
					title="Genres"
					tags={getGenreBreakdown(inPeriod)}
					emptyText="No finished books in this period."
				/>
				<TagBreakdownStats
					title="Moods"
					tags={getMoodBreakdown(inPeriod)}
					emptyText="No finished books in this period."
				/>
			</div>
		</div>
	);
};
