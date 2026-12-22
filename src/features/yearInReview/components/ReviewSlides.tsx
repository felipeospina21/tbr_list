import Image from "next/image";
import type { ReactNode } from "react";
import type { TagShare } from "../../stats/utils/libraryStats";
import type { YearReview } from "../utils/buildYearReview";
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
					{review.covers.length > 0 && (
						<div className="flex gap-2">
							{review.covers.map((cover) => (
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
					)}
				</ReviewSlide>
			),
		},
	];

	if (review.longestBook) {
		slides.push({
			key: "longest",
			node: (
				<ReviewSlide eyebrow="Longest book">
					<Lead>{review.longestBook.title}</Lead>
					<BigNumber value={number.format(review.longestBook.pages)} />
					<Note>pages, by {review.longestBook.author}</Note>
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
				</ReviewSlide>
			),
		});
	}

	if (review.fastestRead) {
		slides.push({
			key: "fastest",
			node: (
				<ReviewSlide eyebrow="Fastest read">
					<Lead>{review.fastestRead.title}</Lead>
					<Note>
						Finished in {review.fastestRead.days}{" "}
						{review.fastestRead.days === 1 ? "day" : "days"}
					</Note>
				</ReviewSlide>
			),
		});
	}

	return slides;
}
