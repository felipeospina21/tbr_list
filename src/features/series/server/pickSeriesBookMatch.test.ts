import assert from "node:assert/strict";
import test from "node:test";

import type { SearchBook } from "../../search/types/search.types";
import { pickSeriesBookMatch } from "./pickSeriesBookMatch";

const result = (title: string, author: string): SearchBook =>
	({ title, author }) as SearchBook;

const wanted = { title: "The Dragon Reborn", author: "Robert Jordan" };

test("matches a title that has a subtitle", () => {
	const match = pickSeriesBookMatch(
		[result("The Dragon Reborn: Book Three", "Robert Jordan")],
		wanted,
	);

	assert.equal(match?.title, "The Dragon Reborn: Book Three");
});

test("ignores accents and punctuation", () => {
	const match = pickSeriesBookMatch(
		[result("El Dragón Renacido", "R. Jordan")],
		{
			title: "El dragon renacido",
			author: "Robert Jordan",
		},
	);

	assert.ok(match);
});

test("prefers the result with the right author", () => {
	const match = pickSeriesBookMatch(
		[
			result("The Dragon Reborn Study Guide", "Someone Else"),
			result("The Dragon Reborn", "Robert Jordan"),
		],
		wanted,
	);

	assert.equal(match?.author, "Robert Jordan");
});

test("returns null instead of guessing", () => {
	assert.equal(
		pickSeriesBookMatch([result("A Different Book", "Robert Jordan")], wanted),
		null,
	);
	assert.equal(pickSeriesBookMatch([], wanted), null);
});
