"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Loader } from "@/components/layout/Loader";
import { useFetchLibraryStats } from "../api/useFetchLibraryStats";
import { useFetchReadingActivity } from "../api/useFetchReadingActivity";
import {
	buildLibraryStats,
	filterListsByGenre,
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
import { GenreFilter } from "./GenreFilter";
import { PeriodFilter } from "./PeriodFilter";
import { ReadingTimeStats } from "./ReadingTimeStats";
import { SeriesProgressStats } from "./SeriesProgressStats";
import { StatsGroup } from "./StatsGroup";
import { StatsTotals } from "./StatsTotals";
import { TagBreakdownStats } from "./TagBreakdownStats";
import { YearInReviewBanner } from "./YearInReviewBanner";

export const StatsSection = () => {
	const { lists, stats } = useFetchLibraryStats();
	const activity = useFetchReadingActivity().data;
	const [period, setPeriod] = useState<Period>(ALL_TIME);
	const [genre, setGenre] = useState<string | null>(null);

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

	// The genre filter only narrows the library overview and series progress.
	const libraryGenres = getGenreBreakdown(Object.values(lists).flat());
	const libraryLists = filterListsByGenre(lists, genre);
	const libraryStats = buildLibraryStats(libraryLists);

	// In December the review is promoted to a banner for the current year.
	const now = new Date();
	const bannerYear = now.getMonth() === 11 ? now.getFullYear() : null;
	const bannerBooks =
		bannerYear !== null && years.includes(bannerYear)
			? filterByPeriod(dated, { year: bannerYear, month: null }).map(
					({ book }) => book,
				)
			: [];
	const showBanner = bannerBooks.length > 0;

	return (
		<div className="flex flex-col gap-14 px-3 pt-4 pb-8 lg:max-w-xl">
			{showBanner && bannerYear !== null && (
				<YearInReviewBanner
					year={bannerYear}
					books={bannerBooks.length}
					pages={sumPages(bannerBooks)}
				/>
			)}
			<StatsGroup title="Right now">
				<CurrentlyReadingStats
					books={lists.reading}
					startDates={getStartDates(activity)}
					progress={getProgressByBook(activity)}
				/>
				<StatsTotals
					items={[
						{ label: "Current streak (months)", value: streaks.current },
						{ label: "Longest streak (months)", value: streaks.longest },
					]}
				/>
			</StatsGroup>

			<StatsGroup
				title="Your library"
				filter={
					libraryGenres.length > 1
						? {
								label: "Genre",
								node: (
									<GenreFilter
										genres={libraryGenres}
										genre={genre}
										onChange={setGenre}
									/>
								),
							}
						: undefined
				}
			>
				<StatsTotals
					items={[
						{ label: "Books in your library", value: libraryStats.total },
						{ label: "To read", value: libraryStats.counts.to_be_read },
						{ label: "Pages waiting in TBR", value: libraryStats.queuePages },
						{
							label: "Did not finish",
							value: libraryStats.counts.did_not_finish,
						},
					]}
				/>
				<SeriesProgressStats series={buildSeriesProgress(libraryLists)} />
			</StatsGroup>

			<StatsGroup
				title="Finished books"
				filter={{
					label: "Period",
					node: (
						<PeriodFilter years={years} period={period} onChange={setPeriod} />
					),
				}}
			>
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
				{years.length > 0 && !showBanner && (
					<Link
						href={`/reading-app/year-in-review/${period.year ?? years[0]}`}
						className="text-sm font-semibold text-amber-bright"
					>
						See your {period.year ?? years[0]} in review
					</Link>
				)}
			</StatsGroup>
		</div>
	);
};
