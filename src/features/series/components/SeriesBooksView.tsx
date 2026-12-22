import { ArrowLeft, Search, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { FC } from "react";
import { Spinner } from "@/components/ui/Spinner";
import { getRatingString } from "@/lib/book";
import { cn } from "@/lib/utils";
import { toSeriesLanguage, useFetchSeries } from "../api/useFetchSeries";
import { SeriesBook } from "../types/series.types";

interface SeriesBooksViewProps {
	seriesId: number;
	seriesName: string | null;
	currentPosition: number | null;
	/** Language of the book the user opened; the series is shown in it. */
	language: string | null;
	onBack: () => void;
}

export const SeriesBooksView: FC<SeriesBooksViewProps> = ({
	seriesId,
	seriesName,
	currentPosition,
	language,
	onBack,
}) => {
	const seriesQuery = useFetchSeries(seriesId, toSeriesLanguage(language));

	return (
		<div className="flex flex-col min-h-0">
			<div className="flex items-center gap-3 px-4 pt-2 pb-3">
				<button
					type="button"
					onClick={onBack}
					aria-label="Back to book details"
					className="p-1 -ml-1 text-stone-light hover:text-paper transition-colors"
				>
					<ArrowLeft size={18} />
				</button>
				<h2 className="font-lora text-lg text-paper truncate">
					{seriesQuery.data?.name ?? seriesName}
				</h2>
			</div>

			<div className="no-scrollbar overflow-y-auto px-4 pb-6">
				{seriesQuery.isLoading && (
					<div className="flex justify-center py-8">
						<Spinner />
					</div>
				)}

				{seriesQuery.isError && (
					<p role="alert" className="font-nunito text-sm text-paper-dim py-6">
						Couldn&apos;t load this series. Please try again later.
					</p>
				)}

				{seriesQuery.data && (
					<ol className="flex flex-col gap-2 list-none p-0 m-0">
						{seriesQuery.data.books.map((book) => (
							<SeriesBookRow
								key={book.hardcoverBookId}
								book={book}
								isCurrent={book.position === currentPosition}
							/>
						))}
					</ol>
				)}
			</div>
		</div>
	);
};

const SeriesBookRow: FC<{ book: SeriesBook; isCurrent: boolean }> = ({
	book,
	isCurrent,
}) => {
	// Novellas sit between main books: indented, smaller and quieter.
	const novella = book.isNovella;
	const details = [novella && "Novella", book.releaseYear]
		.filter(Boolean)
		.join(" · ");

	const content = (
		<>
			<span
				className={cn(
					"font-mono text-xs w-6 shrink-0",
					novella ? "text-stone-light" : "text-amber-bright",
				)}
			>
				{book.position}
			</span>
			<div
				className={cn(
					"relative shrink-0 rounded-sm overflow-hidden bg-stone",
					novella ? "w-7 h-10" : "w-9 h-13",
				)}
			>
				{book.cover && (
					<Image
						src={book.cover}
						alt=""
						fill
						sizes="36px"
						className="object-cover"
					/>
				)}
			</div>
			<div className="flex-1 min-w-0">
				<p
					className={cn(
						"font-nunito truncate",
						novella
							? "text-xs text-paper-dim"
							: "text-sm font-semibold text-paper",
					)}
				>
					{book.title}
				</p>
				<p className="font-nunito text-xs text-stone-light">
					{isCurrent ? "This book" : details}
				</p>
				{book.rating && (
					<span className="flex gap-1 items-center mt-0.5">
						<Star size={10} className="fill-amber stroke-amber" />
						<span className="font-mono text-[11px] text-stone-light">
							{getRatingString(book.rating, book.ratingCount)}
						</span>
					</span>
				)}
			</div>
			{!isCurrent && <Search size={15} className="shrink-0 text-stone-light" />}
		</>
	);

	const rowClassName = cn(
		"flex items-center gap-3 px-3 rounded-lg border",
		novella ? "ml-6 py-1.5" : "py-2",
		isCurrent
			? "border-amber/40 bg-amber-dim"
			: novella
				? "border-transparent"
				: "border-stone",
	);

	if (isCurrent) {
		return <li className={rowClassName}>{content}</li>;
	}

	const query = `${book.title} ${book.author}`.trim();

	return (
		<li>
			<Link
				href={`/reading-app/search?q=${encodeURIComponent(query)}`}
				aria-label={`Search for ${book.title}`}
				className={cn(
					rowClassName,
					"hover:border-stone-light transition-colors",
				)}
			>
				{content}
			</Link>
		</li>
	);
};
