import Link from "next/link";
import type { FC } from "react";

interface YearInReviewBannerProps {
	year: number;
	books: number;
	pages: number;
}

const formatter = new Intl.NumberFormat("en-US");

export const YearInReviewBanner: FC<YearInReviewBannerProps> = ({
	year,
	books,
	pages,
}) => (
	<Link
		href={`/reading-app/year-in-review/${year}`}
		className="group flex flex-col gap-2 border-l-2 border-amber-bright py-2 pl-4 transition-transform hover:translate-x-1"
	>
		<span className="text-xs font-semibold uppercase tracking-widest text-amber-bright">
			Your year in books
		</span>
		<span className="font-serif text-3xl leading-tight text-paper">
			See your {year} in review
		</span>
		<span className="text-sm text-paper-dim">
			{formatter.format(books)} {books === 1 ? "book" : "books"}
			{pages > 0 && `, ${formatter.format(pages)} pages`}. Tap to start.
		</span>
	</Link>
);
