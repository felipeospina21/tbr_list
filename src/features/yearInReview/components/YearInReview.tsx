"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import type { FC } from "react";
import { Loader } from "@/components/layout/Loader";
import { cn } from "@/lib/utils";
import { useSlideNavigation } from "../hooks/useSlideNavigation";
import { useYearReview } from "../hooks/useYearReview";
import { buildSlides } from "./ReviewSlides";

const SWIPE_DISTANCE = 50;

interface YearInReviewProps {
	year: number;
}

export const YearInReview: FC<YearInReviewProps> = ({ year }) => {
	const review = useYearReview(year);
	const count = review ? buildSlides(review).length : 1;
	const { index, next, prev } = useSlideNavigation(count);

	if (!review) return <Loader />;

	if (review.booksFinished === 0) {
		return (
			<div className="flex flex-col gap-4 px-3 py-6 text-sm text-paper-dim">
				<p>No finished books in {year} yet.</p>
				<Link href="/reading-app/stats" className="text-amber-bright">
					Back to stats
				</Link>
			</div>
		);
	}

	const slides = buildSlides(review);
	const slide = slides[index];

	return (
		<section
			aria-label={`${year} in review`}
			className="fixed inset-0 z-50 overflow-hidden bg-night"
		>
			<div className="absolute inset-x-0 top-0 z-10 flex gap-1 px-3 pt-3">
				{slides.map(({ key }, i) => (
					<span
						key={key}
						className={cn(
							"h-0.5 flex-1 rounded-full",
							i <= index ? "bg-amber-bright" : "bg-stone",
						)}
					/>
				))}
			</div>
			<Link
				href="/reading-app/stats"
				className="absolute right-3 top-6 z-20 px-2 py-1 text-xs text-paper-dim"
			>
				Close
			</Link>

			<AnimatePresence mode="wait">
				<motion.div
					key={slide?.key}
					className="h-full"
					initial={{ opacity: 0, y: 16 }}
					animate={{ opacity: 1, y: 0 }}
					exit={{ opacity: 0 }}
					transition={{ duration: 0.25 }}
				>
					{slide?.node}
				</motion.div>
			</AnimatePresence>

			{/* Tap the left third to go back, anywhere else to go on. Swipe works too. */}
			<motion.div
				className="absolute inset-x-0 bottom-0 top-14 z-10"
				drag="x"
				dragConstraints={{ left: 0, right: 0 }}
				dragSnapToOrigin
				dragElastic={0.2}
				onTap={(_, { point }) =>
					point.x < window.innerWidth / 3 ? prev() : next()
				}
				onDragEnd={(_, { offset }) => {
					if (offset.x < -SWIPE_DISTANCE) next();
					if (offset.x > SWIPE_DISTANCE) prev();
				}}
			/>
		</section>
	);
};
