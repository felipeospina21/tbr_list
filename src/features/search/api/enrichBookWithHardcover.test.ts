import assert from "node:assert/strict";
import test from "node:test";

import type { HardcoverBookDocument } from "../types/hardcover.types";
import { enrichBookWithHardcover } from "./enrichBookWithHardcover";
import { mapGoogleBooksVolume } from "./searchGoogleBooks";

const spanishGoogleBook = mapGoogleBooksVolume({
	id: "g-1",
	volumeInfo: {
		title: "El imperio del vampiro",
		authors: ["Jay Kristoff"],
		description: "Google description.",
		pageCount: 300,
		industryIdentifiers: [{ type: "ISBN_13", identifier: "9788418440793" }],
	},
});

const hardcoverDocument: HardcoverBookDocument = {
	title: "Empire of the Vampire",
	alternative_titles: ["L'Empire du vampire", "El imperio del vampiro"],
	author_names: ["Jay Kristoff", "Bon Orthwick"],
	isbns: ["9781250246516"],
	moods: ["dark", "tense"],
	genres: ["Fantasy"],
	featured_series_position: 1,
	featured_series: {
		series: { id: 42, name: "Empire of the Vampire", primary_books_count: 3 },
	},
};

test("skips Hardcover when moods and series are already present", async () => {
	const complete = { ...spanishGoogleBook, moods: ["calm"], seriesName: "S" };
	let calls = 0;
	const result = await enrichBookWithHardcover(complete, async () => {
		calls += 1;
		return [];
	});

	assert.equal(calls, 0);
	assert.equal(result, complete);
});

test("matches a translated title through alternative titles", async () => {
	const result = await enrichBookWithHardcover(spanishGoogleBook, async () => [
		hardcoverDocument,
	]);

	assert.deepEqual(result.moods, ["dark", "tense"]);
	assert.deepEqual(result.genres, ["Fantasy"]);
	assert.equal(result.seriesName, "Empire of the Vampire");
	assert.equal(result.seriesPosition, 1);
	assert.equal(result.seriesCount, 3);
	assert.equal(result.seriesId, 42);
	assert.equal(result.description, "Google description.");
	assert.equal(result.pages, 300);
	assert.equal(result.source, "google-books");
});

test("matches by any edition ISBN even when titles differ", async () => {
	const result = await enrichBookWithHardcover(spanishGoogleBook, async () => [
		{
			...hardcoverDocument,
			alternative_titles: [],
			author_names: ["Someone"],
			isbns: ["978-84-18440-79-3"],
		},
	]);

	assert.deepEqual(result.moods, ["dark", "tense"]);
});

test("ignores a same-title book by a different author", async () => {
	const result = await enrichBookWithHardcover(spanishGoogleBook, async () => [
		{ ...hardcoverDocument, isbns: [], author_names: ["Books LLC"] },
	]);

	assert.equal(result, spanishGoogleBook);
});

test("returns the book unchanged when Hardcover fails", async () => {
	const result = await enrichBookWithHardcover(spanishGoogleBook, async () => {
		throw new Error("Too Many Requests");
	});

	assert.equal(result, spanishGoogleBook);
});
