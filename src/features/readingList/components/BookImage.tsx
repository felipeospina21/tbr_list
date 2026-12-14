import Image from "next/image";
import { FC } from "react";

interface BookImageProps {
	url: string;
	title: string;
	/** Load immediately for covers above the fold (LCP). */
	eager?: boolean;
}
export const BookImage: FC<BookImageProps> = ({ title, url, eager = false }) => {
	return (
		<div className="w-3/12 min-h-[104]">
			<Image
				src={url}
				alt={title}
				className="w-full h-full object-cover"
				width={100}
				height={150}
				loading={eager ? "eager" : "lazy"}
			/>
		</div>
	);
};
