import { Ban, BookOpenText, CircleCheck, Hourglass } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FC } from "react";

// Big and bold enough to read on a phone without labels.
const ICON_PROPS = { size: 18, strokeWidth: 2.25 } as const;

import { useFetchReadingList } from "@/features/readingList/api/useFetchReadingList";
import { ReadingListType } from "@/features/readingList/types";
import { cn } from "@/lib/utils";
import { Spinner } from "../../../components/ui/Spinner";

interface ShelvesProps {
	currentList: ReadingListType;
	/** Smaller tabs that show only icons. */
	compact?: boolean;
}
export const Shelves: FC<ShelvesProps> = ({ currentList, compact = false }) => {
	const listBooksQuery = useFetchReadingList(currentList);
	const listsCount = listBooksQuery.data?.counts;

	const shelves: {
		type: ReadingListType;
		label: string;
		icon: React.ReactNode;
		count: number | undefined;
	}[] = [
		{
			type: "to_be_read",
			label: "TBR",
			icon: <Hourglass {...ICON_PROPS} />,
			count: listsCount?.to_be_read,
		},
		{
			type: "reading",
			label: "Reading",
			icon: <BookOpenText {...ICON_PROPS} />,
			count: listsCount?.reading,
		},
		{
			type: "finished",
			label: "Finished",
			icon: <CircleCheck {...ICON_PROPS} />,
			count: listsCount?.finished,
		},
		{
			type: "did_not_finish",
			label: "DNF",
			icon: <Ban {...ICON_PROPS} />,
			count: listsCount?.did_not_finish,
		},
	];

	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();

	const handleTabChange = (newType: string) => {
		// Filters carry over: they are plain values (mood, genre, length...)
		// that apply to any list.
		const params = new URLSearchParams(searchParams);
		params.set("type", newType);

		// Updates the URL bar without reloading the full page
		router.push(`${pathname}?${params.toString()}`);
	};

	return (
		<div
			className={cn(
				"flex rounded-xl p-1 gap-1 transition-colors duration-200",
				compact ? "bg-transparent" : "bg-surface",
			)}
		>
			{shelves.map((s) => (
				<button
					key={s.type}
					aria-label={`${s.label} (${s.count ?? 0})`}
					aria-pressed={currentList === s.type}
					title={s.label}
					className={cn(
						"flex items-center justify-center gap-1.5 rounded-lg text-xs font-semibold font-nunito transition-all duration-200 active:scale-95",
						compact ? "py-1" : "py-2",
						// The selected tab also shows its label, so it gets more room.
						currentList === s.type && !compact ? "flex-[2]" : "flex-1",
						currentList === s.type ? "bg-surface-high" : "bg-transparent",
						currentList === s.type ? "text-amber-bright" : "text-paper-dim",
						currentList === s.type
							? "shadow-[0_1px_6px_rgba(0,0,0,0.3)]"
							: "none",
					)}
					onClick={() => handleTabChange(s.type)}
				>
					<span className="flex items-center" aria-hidden>
						{s.icon}
					</span>
					{currentList === s.type && !compact && (
						<span aria-hidden>{s.label}</span>
					)}
					<span
						aria-hidden
						className={cn(
							"ml-0.5 text-xs rounded-full px-1.5 py-px transition-all duration-200",
							compact && "hidden",
							currentList === s.type ? "bg-amber-dim" : "bg-stone",
							currentList === s.type ? "text-amber-bright " : "text-paper-dim",
						)}
					>
						{!s.count && s.count !== 0 ? <Spinner /> : s.count}
					</span>
				</button>
			))}
		</div>
	);
};
