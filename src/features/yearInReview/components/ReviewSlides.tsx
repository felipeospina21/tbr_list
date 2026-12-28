import Image from "next/image";
import type { ReactNode } from "react";
import type { TagShare } from "../../stats/utils/libraryStats";
import type { TimedBook } from "../../stats/utils/readingActivity";
import type { ReviewBook, YearReview } from "../utils/buildYearReview";
import { compareToAverage, getPagesPerDay } from "../utils/slideFacts";
import { BigNumber, Lead, Note, ReviewSlide } from "./ReviewSlide";

const number = new Intl.NumberFormat("en-US");

function Ranking({ tags }: { tags: readonly TagShare[] }) {
	return (
		<ol className="flex flex-col gap-3">
			{tags.map(({ label, count }, i) => (
				<li key={label} className="flex items-baseline gap-3">
					<span className="font-serif text-sm text-amber-bright">{i + 1}</span>
					<span className="font-serif text-3xl capitalize text-paper">
						{label}
					</span>
					<span className="text-xs text-paper-dim">{count}</span>
				</li>
			))}
		</ol>
	);
}

function Covers({ covers }: { covers: readonly string[] }) {
	return (
		<div className="flex max-h-[408px] flex-wrap gap-2 overflow-hidden">
			{covers.map((cover) => (
				<Image
					key={cover}
					src={cover}
					alt=""
					width={64}
					height={96}
					className="h-24 w-16 rounded-sm object-cover"
				/>
			))}
		</div>
	);
}

function Cover({ src }: { src: string }) {
	if (!src) return null;
	return (
		<Image
			src={src}
			alt=""
			width={160}
			height={240}
			className="h-60 w-40 rounded-sm object-cover"
		/>
	);
}

function BookSlide({
	eyebrow,
	book,
	averagePages,
}: {
	eyebrow: string;
	book: ReviewBook;
	averagePages: number | null;
}) {
	const comparison = compareToAverage(book.pages, averagePages);
	return (
		<ReviewSlide eyebrow={eyebrow} backdrop={book.cover || undefined}>
			<Cover src={book.cover} />
			<Lead>{book.title}</Lead>
			<BigNumber value={number.format(book.pages)} unit="pages" />
			<Note>by {book.author}</Note>
			{comparison && <Note>{comparison}</Note>}
		</ReviewSlide>
	);
}

function TimedSlide({ eyebrow, book }: { eyebrow: string; book: TimedBook }) {
	const perDay = getPagesPerDay(book.pages, book.days);
	return (
		<ReviewSlide eyebrow={eyebrow} backdrop={book.cover || undefined}>
			<Cover src={book.cover} />
			<Lead>{book.title}</Lead>
			<BigNumber
				value={number.format(book.days)}
				unit={book.days === 1 ? "day" : "days"}
			/>
			<Note>by {book.author}</Note>
			{perDay !== null && (
				<Note>About {number.format(perDay)} pages a day</Note>
			)}
		</ReviewSlide>
	);
}

/** The slides that have data for this year, in story order. */
export function buildSlides(
	review: YearReview,
): { key: string; node: ReactNode }[] {
	const slides: { key: string; node: ReactNode }[] = [
		{
			key: "intro",
			node: (
				<ReviewSlide eyebrow="Your year in books">
					<BigNumber value={String(review.year)} />
					<Lead>Let's look back at what you read.</Lead>
					<Note>Tap to continue</Note>
				</ReviewSlide>
			),
		},
		{
			key: "total",
			node: (
				<ReviewSlide eyebrow="Books finished">
					<BigNumber value={number.format(review.booksFinished)} />
					<Lead>
						{review.pagesRead > 0
							? `That is ${number.format(review.pagesRead)} pages.`
							: "A good year of reading."}
					</Lead>
					{review.covers.length > 0 && <Covers covers={review.covers} />}
				</ReviewSlide>
			),
		},
	];

	if (review.longestBook) {
		slides.push({
			key: "longest",
			node: (
				<BookSlide
					eyebrow="Longest book"
					book={review.longestBook}
					averagePages={review.averagePages}
				/>
			),
		});
	}

	if (review.shortestBook) {
		slides.push({
			key: "shortest",
			node: (
				<BookSlide
					eyebrow="Shortest book"
					book={review.shortestBook}
					averagePages={review.averagePages}
				/>
			),
		});
	}

	if (review.fastestRead) {
		slides.push({
			key: "fastest",
			node: <TimedSlide eyebrow="Fastest read" book={review.fastestRead} />,
		});
	}

	if (review.slowestRead) {
		slides.push({
			key: "slowest",
			node: <TimedSlide eyebrow="Slowest read" book={review.slowestRead} />,
		});
	}

	if (review.averagePages !== null) {
		slides.push({
			key: "average",
			node: (
				<ReviewSlide eyebrow="Average book length">
					<BigNumber value={number.format(review.averagePages)} unit="pages" />
					<Note>per book</Note>
				</ReviewSlide>
			),
		});
	}

	if (review.topGenres.length > 0) {
		slides.push({
			key: "genres",
			node: (
				<ReviewSlide eyebrow="Top genres">
					<Ranking tags={review.topGenres} />
				</ReviewSlide>
			),
		});
	}

	if (review.topMoods.length > 0) {
		slides.push({
			key: "moods",
			node: (
				<ReviewSlide eyebrow="Your moods">
					<Ranking tags={review.topMoods} />
				</ReviewSlide>
			),
		});
	}

	if (review.topSeries) {
		slides.push({
			key: "series",
			node: (
				<ReviewSlide eyebrow="Favorite series">
					<Lead>{review.topSeries.name}</Lead>
					<Note>{review.topSeries.count} books finished</Note>
					<Covers covers={review.topSeries.covers} />
				</ReviewSlide>
			),
		});
	}

	if (review.topAuthor) {
		slides.push({
			key: "author",
			node: (
				<ReviewSlide eyebrow="Most-read author">
					<Lead>{review.topAuthor.name}</Lead>
					<Note>{review.topAuthor.count} books finished</Note>
					<Covers covers={review.topAuthor.covers} />
				</ReviewSlide>
			),
		});
	}

	if (review.busiestMonth) {
		slides.push({
			key: "month",
			node: (
				<ReviewSlide eyebrow="Busiest month">
					<BigNumber value={review.busiestMonth.label} />
					<Note>{review.busiestMonth.count} books finished</Note>
					<ul className="flex max-h-[336px] flex-col gap-3 overflow-hidden">
						{review.busiestMonth.books.map(({ title, cover }) => (
							<li key={title} className="flex items-center gap-3">
								{cover ? (
									<Image
										src={cover}
										alt=""
										width={32}
										height={48}
										className="h-12 w-8 shrink-0 rounded-sm object-cover"
									/>
								) : (
									<span className="h-12 w-8 shrink-0 rounded-sm bg-stone" />
								)}
								<span className="font-serif text-lg leading-snug text-paper">
									{title}
								</span>
							</li>
						))}
					</ul>
				</ReviewSlide>
			),
		});
	}

	return slides;
}
