import type { FC } from "react";
import {
	Drawer,
	DrawerContent,
	DrawerHeader,
	DrawerTitle,
	DrawerTrigger,
} from "@/components/drawer";
import type { SeriesProgress } from "../utils/seriesProgress";
import { TopItemsList } from "./TopItemsList";

const STATUS_LABELS: Record<string, string> = {
	finished: "Read",
	reading: "Reading",
	did_not_finish: "Did not finish",
	to_be_read: "Unread",
};

interface SeriesProgressStatsProps {
	series: readonly SeriesProgress[];
}

export const SeriesProgressStats: FC<SeriesProgressStatsProps> = ({
	series,
}) => (
	<section className="flex flex-col gap-3">
		<h2 className="font-serif text-lg text-paper">Series progress</h2>
		{series.length === 0 ? (
			<p className="text-sm text-paper-dim">No series started yet.</p>
		) : (
			<TopItemsList
				items={series}
				getKey={(item) => item.key}
				renderItem={({ name, finished, total, books }) => (
					<>
						<Drawer>
							<DrawerTrigger className="flex justify-between gap-3 text-left text-sm">
								<span className="truncate text-paper">{name}</span>
								<span className="shrink-0 text-paper-dim">
									{finished} of {total}
								</span>
							</DrawerTrigger>
							<DrawerContent>
								<DrawerHeader>
									<DrawerTitle>{name}</DrawerTitle>
									<p className="text-sm text-paper-dim">
										{finished} of {total} read
									</p>
								</DrawerHeader>
								<ul className="flex flex-col gap-2 overflow-y-auto px-4 pb-6">
									{books.map((book) => (
										<li
											key={book.id}
											className="flex justify-between gap-3 text-sm"
										>
											<span className="truncate text-paper">
												{book.position !== null && `${book.position}. `}
												{book.title}
											</span>
											<span className="shrink-0 text-paper-dim">
												{STATUS_LABELS[book.type] ?? book.type}
											</span>
										</li>
									))}
								</ul>
							</DrawerContent>
						</Drawer>
						<div className="h-1.5 rounded-full bg-surface-high">
							<div
								className="h-full rounded-full bg-amber"
								style={{ width: `${(finished / total) * 100}%` }}
							/>
						</div>
					</>
				)}
			/>
		)}
	</section>
);
