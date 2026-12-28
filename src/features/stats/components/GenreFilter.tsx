import type { FC } from "react";
import { formatTag } from "../../readingList/utils/listFilterLabels";
import type { TagShare } from "../utils/libraryStats";
import { Chip } from "./Chip";

interface GenreFilterProps {
	genres: readonly TagShare[];
	genre: string | null;
	onChange: (genre: string | null) => void;
}

export const GenreFilter: FC<GenreFilterProps> = ({
	genres,
	genre,
	onChange,
}) => (
	<div className="flex gap-2 overflow-x-auto">
		<Chip
			label="All genres"
			active={genre === null}
			onClick={() => onChange(null)}
		/>
		{genres.map(({ label }) => (
			<Chip
				key={label}
				label={formatTag(label)}
				active={genre === label}
				onClick={() => onChange(label)}
			/>
		))}
	</div>
);
