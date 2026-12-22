"use client";

import { type ReactNode, useState } from "react";

const DEFAULT_LIMIT = 5;

interface TopItemsListProps<T> {
	items: readonly T[];
	getKey: (item: T) => string;
	renderItem: (item: T) => ReactNode;
	limit?: number;
}

export const TopItemsList = <T,>({
	items,
	getKey,
	renderItem,
	limit = DEFAULT_LIMIT,
}: TopItemsListProps<T>) => {
	const [expanded, setExpanded] = useState(false);
	const visible = expanded ? items : items.slice(0, limit);

	return (
		<>
			<ul className="flex flex-col gap-3">
				{visible.map((item) => (
					<li key={getKey(item)} className="flex flex-col gap-1">
						{renderItem(item)}
					</li>
				))}
			</ul>
			{items.length > limit && (
				<button
					type="button"
					aria-expanded={expanded}
					onClick={() => setExpanded((value) => !value)}
					className="self-start text-sm text-amber hover:underline"
				>
					{expanded ? "Show less" : `Show all ${items.length}`}
				</button>
			)}
		</>
	);
};
