import Image from "next/image";
import { FC } from "react";

interface BookImageProps {
	url: string;
	title: string;
	/** Load immediately for covers above the fold (LCP). */
	eager?: boolean;
	/** Compact: a fixed 40x56 thumbnail, about half the regular card height. */
	compact?: boolean;
}
export const BookImage: FC<BookImageProps> = ({
	title,
	url,
	eager = false,
	compact = false,
}) => {
	return (
		<div className={compact ? "w-10 h-14 shrink-0" : "w-3/12 min-h-[104]"}>
			<Image
				src={url}
				alt={title}
				className="w-full h-full object-cover"
				width={compact ? 40 : 100}
				height={compact ? 56 : 150}
				loading={eager ? "eager" : "lazy"}
			/>
		</div>
	);
};
