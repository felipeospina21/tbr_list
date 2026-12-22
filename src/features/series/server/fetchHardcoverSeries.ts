import { HARDCOVER_API_KEY } from "@/features/search/constants";
import { apiFetch } from "@/lib/api/apiFetch";
import { normalizeHardcoverAuthorization } from "@/lib/hardcover";
import { Series } from "../types/series.types";
import { HardcoverBookSeriesRow, selectSeriesBooks } from "./selectSeriesBooks";

type HardcoverSeriesResponse = {
	series_by_pk?: {
		id: number;
		name: string;
		book_series?: HardcoverBookSeriesRow[];
	} | null;
};

/**
 * @param language ISO 639-1 code (e.g. "es"). When set, titles and covers
 * come from the most-read edition in that language, if one exists.
 */
export async function fetchHardcoverSeries(
	id: number,
	language: string | null = null,
): Promise<Series | null> {
	// Hasura supports @include, so one query covers both cases.
	const response = await apiFetch<HardcoverSeriesResponse>(
		"https://api.hardcover.app/v1/graphql",
		{
			method: "POST",
			headers: {
				Accept: "application/json",
				Authorization: normalizeHardcoverAuthorization(HARDCOVER_API_KEY),
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				query: `
				query Series($id: Int!, $language: String!, $withLanguage: Boolean!) {
					series_by_pk(id: $id) {
						id
						name
						book_series(order_by: { position: asc }) {
							position
							book {
								id
								title
								release_year
								rating
								ratings_count
								compilation
								users_count
								image { url }
								editions(
									where: { language: { code2: { _eq: $language } } }
									order_by: { users_count: desc }
									limit: 1
								) @include(if: $withLanguage) {
									title
									image { url }
								}
								contributions(limit: 1) { author { name } }
							}
						}
					}
				}
			`,
				variables: {
					id,
					language: language ?? "",
					withLanguage: language !== null,
				},
			}),
		},
	);

	const series = response.series_by_pk;

	if (!series) {
		return null;
	}

	return {
		id: series.id,
		name: series.name,
		books: selectSeriesBooks(series.book_series ?? []),
	};
}
