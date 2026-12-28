import Image from "next/image";
import type { FC } from "react";
import {
	Drawer,
	DrawerContent,
	DrawerDescription,
	DrawerHeader,
	DrawerTitle,
	DrawerTrigger,
} from "@/components/drawer";
import { cn } from "@/lib/utils";
import type { SeriesBook, SeriesProgress } from "../utils/seriesProgress";

const STATUS_LABELS: Record<string, string> = {
	finished: "Read",
	reading: "Reading",
	did_not_finish: "Did not finish",
	to_be_read: "Unread",
};

type SeriesProgressDrawerProps = Pick<
	SeriesProgress,
	"name" | "finished" | "total" | "books"
>;

/** The series row on the stats page, opening the books you have in it. */
export const SeriesProgressDrawer: FC<SeriesProgressDrawerProps> = ({
	name,
	finished,
	total,
	books,
}) => (
	<Drawer>
		<DrawerTrigger className="flex justify-between gap-3 text-left text-sm">
			<span className="truncate text-paper">{name}</span>
			<span className="shrink-0 text-paper-dim">
				{finished} of {total}
			</span>
		</DrawerTrigger>
		<DrawerContent className="bg-surface-high text-paper border-transparent">
			<DrawerHeader className="text-left">
				<DrawerTitle className="font-lora text-lg">{name}</DrawerTitle>
				<DrawerDescription className="text-paper-dim">
					{finished} of {total} read
				</DrawerDescription>
			</DrawerHeader>
			<ol className="no-scrollbar flex list-none flex-col gap-2 overflow-y-auto px-4 pb-6">
				{books.map((book) => (
					<SeriesProgressRow key={book.id} book={book} />
				))}
			</ol>
		</DrawerContent>
	</Drawer>
);

// Same row treatment as the series view in the book details drawer.
const SeriesProgressRow: FC<{ book: SeriesBook }> = ({ book }) => (
	<li
		className={cn(
			"flex items-center gap-3 rounded-lg border px-3 py-2",
			book.type === "reading" ? "border-amber/40 bg-amber-dim" : "border-stone",
		)}
	>
		<span className="w-6 shrink-0 font-mono text-xs text-amber-bright">
			{book.position}
		</span>
		<div className="relative h-13 w-9 shrink-0 overflow-hidden rounded-sm bg-stone">
			{book.cover && (
				<Image
					src={book.cover}
					alt=""
					fill
					sizes="36px"
					className="object-cover"
				/>
			)}
		</div>
		<div className="min-w-0 flex-1">
			<p className="truncate font-nunito text-sm font-semibold text-paper">
				{book.title}
			</p>
			<p className="font-nunito text-xs text-stone-light">
				{STATUS_LABELS[book.type] ?? book.type}
			</p>
		</div>
	</li>
);
