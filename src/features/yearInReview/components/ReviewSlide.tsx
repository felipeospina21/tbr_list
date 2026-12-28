import Image from "next/image";
import type { FC, ReactNode } from "react";

interface ReviewSlideProps {
	eyebrow: string;
	children: ReactNode;
	/** Cover shown as a blurred, darkened wash behind the slide. */
	backdrop?: string;
}

/** Shared layout: a small label, then the content, vertically centered. */
export const ReviewSlide: FC<ReviewSlideProps> = ({
	eyebrow,
	children,
	backdrop,
}) => (
	<div className="relative flex h-full flex-col justify-center gap-6 px-6 pb-16 pt-20 lg:px-24">
		{backdrop && (
			<div aria-hidden className="absolute inset-0 -z-10 overflow-hidden">
				<Image
					src={backdrop}
					alt=""
					fill
					sizes="100vw"
					className="scale-125 object-cover opacity-60 blur-2xl saturate-150"
				/>
				<div className="absolute inset-0 bg-linear-to-b from-night/30 via-night/40 to-night/90" />
			</div>
		)}
		<p className="text-xs font-semibold uppercase tracking-widest text-amber-bright">
			{eyebrow}
		</p>
		{children}
	</div>
);

/** The unit sits beside the number on its baseline, and wraps below when there is no room. */
export const BigNumber: FC<{ value: string; unit?: string }> = ({
	value,
	unit,
}) => (
	<p className="flex flex-wrap items-baseline gap-x-3 font-serif leading-none text-paper">
		<span className="text-8xl">{value}</span>
		{unit && <span className="text-3xl text-paper-dim">{unit}</span>}
	</p>
);

export const Lead: FC<{ children: ReactNode }> = ({ children }) => (
	<p className="font-serif text-2xl leading-snug text-paper">{children}</p>
);

export const Note: FC<{ children: ReactNode }> = ({ children }) => (
	<p className="text-sm text-paper-dim">{children}</p>
);
