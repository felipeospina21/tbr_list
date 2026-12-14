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

// One request, no per-hit edition lookups: Hardcover rate-limits bursts hard.
export async function searchHardcoverDocuments(
	query: string,
	perPage = 5,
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
				query SearchBooks($query: String!, $perPage: Int!) {
					search(query: $query, query_type: "Book", per_page: $perPage, page: 1) {
						results
					}
				}
			`,
				variables: { query, perPage },
			}),
		},
	);

	return (response.search?.results?.hits ?? [])
		.map((hit) => hit.document)
		.filter((document): document is HardcoverBookDocument => !!document);
}
