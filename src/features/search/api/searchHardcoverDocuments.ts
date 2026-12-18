import { apiFetch } from "@/lib/api/apiFetch";
import { normalizeHardcoverAuthorization } from "@/lib/hardcover";
import { HARDCOVER_API_KEY } from "../constants";
import { HardcoverBookDocument } from "../types/hardcover.types";

type HardcoverSearchResponse = {
	search?: {
		results?: {
			hits?: Array<{ document?: HardcoverBookDocument }>;
		};
	};
};

export type HardcoverSearchOptions = {
	/** Comma separated attributes to search, e.g. "genres,moods". */
	fields?: string;
	/** Comma separated weights, one for each field. */
	weights?: string;
	/** Comma separated typo tolerance, one for each field. Needed with `fields`. */
	typos?: string;
	/** e.g. "_text_match:desc,users_count:desc". */
	sort?: string;
};

// One request, no per-hit edition lookups: Hardcover rate-limits bursts hard.
export async function searchHardcoverDocuments(
	query: string,
	perPage = 5,
	options: HardcoverSearchOptions = {},
): Promise<HardcoverBookDocument[]> {
	const response = await apiFetch<HardcoverSearchResponse>(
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
				query SearchBooks($query: String!, $perPage: Int!, $fields: String, $weights: String, $typos: String, $sort: String) {
					search(query: $query, query_type: "Book", per_page: $perPage, page: 1, fields: $fields, weights: $weights, typos: $typos, sort: $sort) {
						results
					}
				}
			`,
				variables: { query, perPage, ...options },
			}),
		},
	);

	return (response.search?.results?.hits ?? [])
		.map((hit) => hit.document)
		.filter((document): document is HardcoverBookDocument => !!document);
}
