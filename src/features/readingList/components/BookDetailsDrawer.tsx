import { isDragging, motion } from "framer-motion";
import { FC, ReactNode, useState } from "react";
import {
	Drawer,
	DrawerContent,
	DrawerDescription,
	DrawerFooter,
	DrawerHeader,
	DrawerTitle,
	DrawerTrigger,
} from "@/components/drawer";
import {
	getBookSeriesString,
	getPublisherString,
	getRatingString,
} from "@/lib/book";
import { cn } from "@/lib/utils";
import { ReadingListBook } from "../server/queries/getReadingListWithBooks";
import { ChevronRight, Star } from "lucide-react";
import {
	toSeriesLanguage,
	useFetchSeries,
} from "@/features/series/api/useFetchSeries";
import { SeriesBooksView } from "@/features/series/components/SeriesBooksView";
import { BookDatesEditor } from "@/features/stats/components/BookDatesEditor";

interface BookDetailsDrawerProps {
	children: ReactNode;
	trigger: ReactNode;
	book: ReadingListBook;
}

export const BookDetailsDrawer: FC<BookDetailsDrawerProps> = ({
	children,
	trigger,
	book,
}) => {
	const [isOpen, setIsOpen] = useState(false);
	const [view, setView] = useState<"details" | "series">("details");

	// The saved count goes stale as series grow; once the drawer is open, use
	// the live series (same query the series view reads, so no extra request).
	const seriesQuery = useFetchSeries(
		isOpen ? book.seriesId : null,
		toSeriesLanguage(book.language),
	);
	// "N of M" counts main books only, like Hardcover's primary count.
	const seriesCount =
		seriesQuery.data?.books.filter((b) => !b.isNovella).length ||
		book.seriesCount;
	const isSeries = book.seriesPosition && seriesCount;
	const footer = isSeries
		? getBookSeriesString(book.seriesName, book.seriesPosition, seriesCount)
		: "";
	const showSeries = view === "series" && book.seriesId !== null;

	return (
		<Drawer
			onOpenChange={(open) => {
				setIsOpen(open);
				if (!open) setView("details");
			}}
		>
			<motion.div
				layout
				initial={{ opacity: 0, y: 6 }}
				animate={{ opacity: 1, y: 0 }}
				exit={{ opacity: 0, y: -6 }}
				className={cn(
					"flex items-stretch rounded-xl border overflow-hidden transition-shadow relative",
					isDragging.y ? "bg-surface-high " : "bg-surface-raised",
					isDragging.y ? "border-amber" : "border-stone",
					isDragging.y
						? `shadow-[0_16px_40px_rgba(0,0,0,0.5),0_0_0_1px_var(--color-amber)]`
						: "shadow-[0_1px_4px_rgba(0,0,0,0.25)]",
				)}
			>
				{children}

				<DrawerTrigger asChild>{trigger}</DrawerTrigger>

				<DrawerContent className="bg-surface-high text-paper border-transparent">
					{showSeries && book.seriesId !== null ? (
						<>
							<DrawerTitle className="sr-only">{book.seriesName}</DrawerTitle>
							<SeriesBooksView
								seriesId={book.seriesId}
								seriesName={book.seriesName}
								currentPosition={book.seriesPosition}
								language={book.language}
								onBack={() => setView("details")}
							/>
						</>
					) : (
						<>
							<DrawerHeader>
								<DrawerTitle className="flex gap-5">{book.title}</DrawerTitle>
								<DrawerDescription className="text-left text-paper-dim">
									{getPublisherString(book.publisher, book.publisherYear)}
								</DrawerDescription>
								{book.rating && (
									<span className="flex gap-1 items-center">
										<Star size={11} className="fill-amber stroke-amber" />
										<p className="text-[12px] font-mono">
											{getRatingString(book.rating, book.ratingCount)}
										</p>
									</span>
								)}
							</DrawerHeader>
							<div className="no-scrollbar overflow-y-auto px-4">
								{book.description}
							</div>

							<BookDatesEditor key={book.id} bookId={book.id} />

							<DrawerFooter className="text-center text-amber-bright">
								{book.seriesId !== null && book.seriesName ? (
									<button
										type="button"
										onClick={() => setView("series")}
										className="inline-flex items-center justify-center gap-1 underline-offset-4 hover:underline"
									>
										{footer || book.seriesName}
										<ChevronRight size={14} />
									</button>
								) : (
									footer
								)}
							</DrawerFooter>
						</>
					)}
				</DrawerContent>
			</motion.div>
		</Drawer>
	);
};
