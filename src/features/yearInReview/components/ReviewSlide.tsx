import type { FC, ReactNode } from "react";

interface ReviewSlideProps {
	eyebrow: string;
	children: ReactNode;
}

/** Shared layout: a small label, then the content anchored low like a magazine spread. */
export const ReviewSlide: FC<ReviewSlideProps> = ({ eyebrow, children }) => (
	<div className="flex h-full flex-col justify-end gap-5 px-6 pb-24 pt-20">
		<p className="text-xs font-semibold uppercase tracking-widest text-amber-bright">
			{eyebrow}
		</p>
		{children}
	</div>
);

export const BigNumber: FC<{ value: string }> = ({ value }) => (
	<p className="font-serif text-8xl leading-none text-paper">{value}</p>
);

export const Lead: FC<{ children: ReactNode }> = ({ children }) => (
	<p className="font-serif text-2xl leading-snug text-paper">{children}</p>
);

export const Note: FC<{ children: ReactNode }> = ({ children }) => (
	<p className="text-sm text-paper-dim">{children}</p>
);
