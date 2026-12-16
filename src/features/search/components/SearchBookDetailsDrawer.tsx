import { CheckCircle, Plus } from "lucide-react";
import Image from "next/image";
import { FC } from "react";
import {
	Drawer,
	DrawerContent,
	DrawerDescription,
	DrawerFooter,
	DrawerHeader,
	DrawerTitle,
} from "@/components/drawer";
import { Spinner } from "@/components/ui/Spinner";
import { getPublisherString, htmlToText } from "@/lib/book";
import { T } from "@/tokens";
import { SearchBook } from "../types/search.types";

interface SearchBookDetailsDrawerProps {
	book: SearchBook | null;
	isAdded: boolean;
	isAdding: boolean;
	onAdd: (book: SearchBook) => void;
	onClose: () => void;
}

export const SearchBookDetailsDrawer: FC<SearchBookDetailsDrawerProps> = ({
	book,
	isAdded,
	isAdding,
	onAdd,
	onClose,
}) => (
	<Drawer open={book !== null} onOpenChange={(open) => !open && onClose()}>
		<DrawerContent className="bg-surface-high text-paper border-transparent">
			{book && (
				<>
					<DrawerHeader className="flex-row gap-4 text-left">
						<Image
							src={book.cover}
							alt={book.title}
							width={64}
							height={96}
							className="w-16 h-24 object-cover rounded-md shrink-0"
						/>
						<div className="flex flex-col gap-0.5 min-w-0">
							<DrawerTitle>{book.title}</DrawerTitle>
							<DrawerDescription className="text-left text-paper-dim">
								{book.author}
							</DrawerDescription>
							<p className="text-xs text-paper-dim">
								{[
									getPublisherString(book.publisher, book.publishedYear),
									book.pages ? `${book.pages} pages` : "",
								]
									.filter(Boolean)
									.join(" · ")}
							</p>
						</div>
					</DrawerHeader>
					<div className="no-scrollbar overflow-y-auto px-4 whitespace-pre-line">
						{htmlToText(book.description)}
					</div>
					<DrawerFooter>
						{isAdded ? (
							<span
								className="inline-flex items-center justify-center gap-2 text-sm"
								style={{ color: T.paperDim }}
							>
								<CheckCircle size={15} /> Added to TBR
							</span>
						) : (
							<button
								type="button"
								onClick={() => onAdd(book)}
								disabled={isAdding}
								className="inline-flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold transition-all active:scale-95"
								style={{ backgroundColor: T.amber, color: T.night }}
							>
								{isAdding ? <Spinner /> : <Plus size={15} />} Add to TBR
							</button>
						)}
					</DrawerFooter>
				</>
			)}
		</DrawerContent>
	</Drawer>
);
