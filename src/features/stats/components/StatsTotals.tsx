import type { FC } from "react";

const formatter = new Intl.NumberFormat("en-US");

export type StatItem = { label: string; value: number };

interface StatsTotalsProps {
	items: readonly StatItem[];
}

export const StatsTotals: FC<StatsTotalsProps> = ({ items }) => (
	<dl className="grid grid-cols-2 gap-x-6 gap-y-5">
		{items.map(({ label, value }) => (
			<div key={label} className="flex flex-col gap-1">
				<dt className="text-xs text-paper-dim">{label}</dt>
				<dd className="font-serif text-3xl text-paper">
					{formatter.format(value)}
				</dd>
			</div>
		))}
	</dl>
);
