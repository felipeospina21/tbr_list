import { FC, ReactNode, useMemo } from "react";
import {
	Drawer,
	DrawerContent,
	DrawerDescription,
	DrawerFooter,
	DrawerHeader,
	DrawerTitle,
} from "@/components/drawer";
import type { ListView } from "../hooks/useListView";
import type { ReadingListBook } from "../server/queries/getReadingListWithBooks";
import {
	formatLanguage,
	formatTag,
	LENGTH_LABELS,
	SERIES_LABELS,
} from "../utils/listFilterLabels";
import {
	BOOK_LENGTHS,
	countBy,
	filterBooks,
	finishedYears,
	getBookLength,
	getFinishedYear,
	getMainGenre,
	type ListFilters,
	SERIES_FILTERS,
	setFinishedYear,
	topTags,
} from "../utils/listFilters";
import { FilterChip } from "./FilterChip";
import { FinishedRangePicker } from "./FinishedRangePicker";
import { ViewToggle } from "./ViewToggle";

const TAG_LIMIT = 12;

interface FilterDrawerProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	books: readonly ReadingListBook[];
	filters: ListFilters;
	onChange: (filters: ListFilters) => void;
	onClear: () => void;
	view: ListView;
	onViewChange: (view: ListView) => void;
}

function toggle(values: readonly string[], value: string) {
	return values.includes(value)
		? values.filter((v) => v !== value)
		: [...values, value];
}

export const FilterDrawer: FC<FilterDrawerProps> = ({
	open,
	onOpenChange,
	books,
	filters,
	onChange,
	onClear,
	view,
	onViewChange,
}) => {
	// Counts reflect the current selection, so they show what a tap leaves.
	const matching = useMemo(() => filterBooks(books, filters), [books, filters]);

	const moods = topTags(matching, (b) => b.moods, filters.moods, TAG_LIMIT);
	const genres = topTags(
		matching,
		(b) => {
			const genre = getMainGenre(b);
			return genre ? [genre] : [];
		},
		filters.genre ? [filters.genre] : [],
		TAG_LIMIT,
	);
	const lengths = countBy(matching, BOOK_LENGTHS, (b) =>
		getBookLength(b.pages),
	);
	const series = countBy(matching, SERIES_FILTERS, (b) =>
		b.seriesName ? "series" : "standalone",
	);
	const languages = [
		...new Set(books.map((b) => b.language).filter((l): l is string => !!l)),
	].sort();
	const languageCounts = countBy(matching, languages, (b) => b.language);

	const years = finishedYears(books);
	const yearCounts = countBy(matching, years.map(String), (b) =>
		String(getFinishedYear(b)),
	);

	return (
		<Drawer open={open} onOpenChange={onOpenChange}>
			<DrawerContent className="bg-surface-high text-paper border-transparent">
				<DrawerHeader className="text-left">
					<DrawerTitle className="font-lora text-lg">
						View and filter
					</DrawerTitle>
					<DrawerDescription className="text-paper-dim">
						{matching.length} of {books.length} books
					</DrawerDescription>
				</DrawerHeader>

				<div className="no-scrollbar overflow-y-auto px-4 flex flex-col gap-5 pb-2">
					<FilterGroup title="View">
						<ViewToggle view={view} onChange={onViewChange} />
					</FilterGroup>

					<FilterGroup title="Mood" hidden={moods.length === 0}>
						{moods.map((option) => (
							<FilterChip
								key={option.value}
								label={formatTag(option.value)}
								count={option.count}
								selected={filters.moods.includes(option.value)}
								onToggle={() =>
									onChange({
										...filters,
										moods: toggle(filters.moods, option.value),
									})
								}
							/>
						))}
					</FilterGroup>

					<FilterGroup title="Genre" hidden={genres.length === 0}>
						{genres.map((option) => (
							<FilterChip
								key={option.value}
								label={formatTag(option.value)}
								count={option.count}
								selected={filters.genre === option.value}
								onToggle={() =>
									onChange({
										...filters,
										genre: filters.genre === option.value ? null : option.value,
									})
								}
							/>
						))}
					</FilterGroup>

					<FilterGroup title="Length">
						{BOOK_LENGTHS.map((length) => (
							<FilterChip
								key={length}
								label={LENGTH_LABELS[length]}
								count={lengths[length]}
								selected={filters.length === length}
								onToggle={() =>
									onChange({
										...filters,
										length: filters.length === length ? null : length,
									})
								}
							/>
						))}
					</FilterGroup>

					<FilterGroup title="Series">
						{SERIES_FILTERS.map((value) => (
							<FilterChip
								key={value}
								label={SERIES_LABELS[value]}
								count={series[value]}
								selected={filters.series === value}
								onToggle={() =>
									onChange({
										...filters,
										series: filters.series === value ? null : value,
									})
								}
							/>
						))}
					</FilterGroup>

					<FilterGroup title="Language" hidden={languages.length < 2}>
						{languages.map((language) => (
							<FilterChip
								key={language}
								label={formatLanguage(language)}
								count={languageCounts[language]}
								selected={filters.language === language}
								onToggle={() =>
									onChange({
										...filters,
										language: filters.language === language ? null : language,
									})
								}
							/>
						))}
					</FilterGroup>

					<FilterGroup title="Finished" hidden={years.length === 0}>
						{years.map((year) => (
							<FilterChip
								key={year}
								label={String(year)}
								count={yearCounts[String(year)]}
								selected={filters.finishedYear === year}
								onToggle={() =>
									onChange(
										setFinishedYear(
											filters,
											filters.finishedYear === year ? null : year,
										),
									)
								}
							/>
						))}
						<FinishedRangePicker filters={filters} onChange={onChange} />
					</FilterGroup>
				</div>

				<DrawerFooter className="flex-row gap-3">
					<button
						type="button"
						onClick={onClear}
						className="flex-1 py-2.5 rounded-lg border border-stone font-nunito text-xs font-semibold uppercase tracking-wider text-paper-dim"
					>
						Clear
					</button>
					<button
						type="button"
						onClick={() => onOpenChange(false)}
						className="flex-1 py-2.5 rounded-lg bg-amber font-nunito text-xs font-semibold uppercase tracking-wider text-surface"
					>
						Show {matching.length} books
					</button>
				</DrawerFooter>
			</DrawerContent>
		</Drawer>
	);
};

const FilterGroup: FC<{
	title: string;
	hidden?: boolean;
	children: ReactNode;
}> = ({ title, hidden = false, children }) =>
	hidden ? null : (
		<section>
			<h3 className="font-nunito text-[11px] font-semibold uppercase tracking-widest text-stone-light mb-2">
				{title}
			</h3>
			<div className="flex flex-wrap gap-2">{children}</div>
		</section>
	);
