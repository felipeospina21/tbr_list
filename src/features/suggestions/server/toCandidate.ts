import type { HardcoverBookDocument } from "@/features/search/types/hardcover.types";
import type { Candidate } from "../types/suggestions.types";

/** Null for results too incomplete to show. */
export function toCandidate(document: HardcoverBookDocument): Candidate | null {
	const title = document.title?.trim();
	if (document.id === undefined || !title) return null;

	return {
		id: String(document.id),
		title,
		alternativeTitles: document.alternative_titles ?? [],
		authors: document.author_names ?? [],
		genres: document.genres ?? [],
		moods: document.moods ?? [],
		rating: typeof document.rating === "number" ? document.rating : null,
		ratingsCount: document.ratings_count ?? 0,
		cover: document.image?.url ?? null,
		pages: document.pages ?? null,
		releaseYear: document.release_year ?? null,
		seriesName:
			document.featured_series?.series?.name?.trim() ??
			document.series_names?.[0]?.trim() ??
			null,
		seriesPosition:
			document.featured_series_position ??
			document.featured_series?.position ??
			null,
		isCompilation: document.compilation === true,
	};
}
