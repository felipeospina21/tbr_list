import assert from "node:assert/strict";
import test from "node:test";

import { selectSeriesBooks } from "./selectSeriesBooks";

const book = (id: number, title: string, users: number, extra = {}) => ({
	id,
	title,
	users_count: users,
	release_year: 1990,
	image: { url: `https://img/${id}.jpg` },
	contributions: [{ author: { name: "Dan Simmons" } }],
	...extra,
});

test("keeps one book per whole position, preferring the most read", () => {
	const result = selectSeriesBooks([
		{ position: 0.5, book: book(1, "Novella", 900) },
		{ position: 1, book: book(2, "Hyperion (Italian)", 10) },
		{ position: 1, book: book(3, "Hyperion", 500) },
		{
			position: 1,
			book: book(4, "Hyperion Cantos", 999, { compilation: true }),
		},
		{ position: 2, book: book(5, "The Fall of Hyperion", 300) },
		{ position: 2.5, book: book(6, "Orphans of the Helix", 50) },
		{ position: null, book: book(7, "Unnumbered", 50) },
	]);

	assert.deepEqual(
		result.map((b) => [b.position, b.title]),
		[
			[1, "Hyperion"],
			[2, "The Fall of Hyperion"],
		],
	);
	assert.equal(result[0].author, "Dan Simmons");
	assert.equal(result[0].hardcoverBookId, 3);
});

test("uses the language edition's title and cover when present", () => {
	const [result] = selectSeriesBooks([
		{
			position: 2,
			book: book(5, "The Fall of Hyperion", 300, {
				editions: [
					{
						title: "La caída de Hyperion",
						image: { url: "https://img/es.jpg" },
					},
				],
			}),
		},
		{ position: 3, book: book(6, "Endymion", 200, { editions: [] }) },
	]);

	assert.equal(result.title, "La caída de Hyperion");
	assert.equal(result.cover, "https://img/es.jpg");
});

test("falls back to the main title when no edition exists in the language", () => {
	const [result] = selectSeriesBooks([
		{ position: 3, book: book(6, "Endymion", 200, { editions: [] }) },
	]);

	assert.equal(result.title, "Endymion");
	assert.equal(result.cover, "https://img/6.jpg");
});

test("prefers a translated book over a more-read one without the language", () => {
	const [result] = selectSeriesBooks([
		{
			position: 1,
			book: book(1, "The Darkness That Comes Before", 963, { editions: [] }),
		},
		{
			position: 1,
			book: book(2, "En el principio fue la oscuridad", 7, {
				editions: [{ title: "En el principio fue la oscuridad", image: null }],
			}),
		},
	]);

	assert.equal(result.hardcoverBookId, 2);
	assert.equal(result.title, "En el principio fue la oscuridad");
});
