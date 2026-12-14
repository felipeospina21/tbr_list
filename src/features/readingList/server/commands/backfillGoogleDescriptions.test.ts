import assert from "node:assert/strict";
import test from "node:test";

import { mapGoogleBooksVolume } from "@/features/search/api/searchGoogleBooks";
import {
	type DescriptionCandidate,
	findLocalizedDescription,
	needsLocalizedDescription,
} from "./backfillGoogleDescriptions";

const ENGLISH =
	"Some feel the Lady, newly risen from centuries in the grave, is the dark power of the world and that she has come back to rule.";
const SPANISH =
	"Algunos creen que la Dama, que ha vuelto de la tumba, es el poder oscuro del mundo y que ha regresado para gobernar con su ejército.";

const book: DescriptionCandidate = {
	id: "b1",
	title: "La Compañía Negra",
	author: "Glen Cook",
	isbn10: null,
	isbn13: "9788417460679",
	description: ENGLISH,
	language: "es",
};

const edition = (extra: Record<string, unknown>) =>
	mapGoogleBooksVolume({
		id: "g1",
		volumeInfo: { title: "La Compañía Negra", language: "es", ...extra },
	});

test("flags Spanish books with English or missing descriptions only", () => {
	assert.equal(needsLocalizedDescription(book), true);
	assert.equal(
		needsLocalizedDescription({ ...book, description: SPANISH }),
		false,
	);
	assert.equal(
		needsLocalizedDescription({
			...book,
			description: "No description available.",
		}),
		true,
	);
	assert.equal(needsLocalizedDescription({ ...book, language: "en" }), false);
	assert.equal(needsLocalizedDescription({ ...book, language: "de" }), false);
});

test("skips an English description on the same ISBN and finds a Spanish one by title", async () => {
	const queries: string[] = [];
	const result = await findLocalizedDescription(book, async (query) => {
		queries.push(query);
		return query.startsWith("isbn:")
			? {
					results: [
						edition({
							description: ENGLISH,
							industryIdentifiers: [
								{ type: "ISBN_13", identifier: "9788417460679" },
							],
						}),
					],
				}
			: { results: [edition({ description: SPANISH })] };
	});

	assert.equal(result, SPANISH);
	assert.equal(queries.length, 2);
});

test("ignores a Spanish description from a different title", async () => {
	const result = await findLocalizedDescription(book, async () => ({
		results: [edition({ title: "Otra novela", description: SPANISH })],
	}));

	assert.equal(result, null);
});
