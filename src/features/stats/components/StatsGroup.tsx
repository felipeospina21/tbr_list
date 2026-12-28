import type { FC, ReactNode } from "react";

interface StatsGroupProps {
	title: string;
	/** Optional filter shown under the title; it applies to this group only. */
	filter?: { label: string; node: ReactNode };
	children: ReactNode;
}

/** One titled section of the stats page. */
export const StatsGroup: FC<StatsGroupProps> = ({
	title,
	filter,
	children,
}) => (
	<section className="flex flex-col gap-8">
		<div className="flex flex-col gap-3">
			<h2 className="font-serif text-2xl text-paper">{title}</h2>
			{filter && (
				<div className="flex flex-col gap-2">
					<h3 className="font-nunito text-[11px] font-semibold uppercase tracking-widest text-stone-light">
						{filter.label}
					</h3>
					{filter.node}
				</div>
			)}
		</div>
		{children}
	</section>
);
