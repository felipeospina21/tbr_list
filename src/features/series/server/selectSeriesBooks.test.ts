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

test("keeps one book per position, preferring the most read", () => {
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
		result.map((b) => [b.position, b.title, b.isNovella]),
		[
			[0.5, "Novella", true],
			[1, "Hyperion", false],
			[2, "The Fall of Hyperion", false],
			[2.5, "Orphans of the Helix", true],
		],
	);
	assert.equal(result[1].author, "Dan Simmons");
	assert.equal(result[1].hardcoverBookId, 3);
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

test("drops split volumes, adaptations and barely-read novellas", () => {
	const result = selectSeriesBooks([
		{ position: 1, book: book(1, "The Way of Kings", 10000) },
		{ position: 1.1, book: book(2, "The Way of Kings, Part 1", 520) },
		{
			position: 1.3,
			book: book(3, "The Way of Kings (3 of 5) [Dramatized Adaptation]", 13),
		},
		{ position: 2, book: book(4, "Words of Radiance", 8000) },
		{ position: 2.2, book: book(5, "La Chute d'Hyperion 2", 300) },
		{ position: 2.5, book: book(6, "Edgedancer", 3800) },
		{ position: 3, book: book(7, "Oathbringer", 7000) },
		{ position: 3.2, book: book(8, "Il risveglio di Oathbringer", 1) },
		{ position: 4.5, book: book(9, "Orphans of the Helix", 200) },
	]);

	assert.deepEqual(
		result.map((b) => b.title),
		[
			"The Way of Kings",
			"Words of Radiance",
			"Edgedancer",
			"Oathbringer",
			"Orphans of the Helix",
		],
	);
});
