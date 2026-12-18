import assert from "node:assert/strict";
import test from "node:test";

import type { Candidate, TasteProfile } from "../types/suggestions.types";
import { rankSuggestions, titleKeys } from "./rankSuggestions";

const profile: TasteProfile = {
	sources: [],
	genres: new Map([["fantasy", { weight: 2, because: "Dune" }]]),
	moods: new Map([["adventurous", { weight: 2, because: "Dune" }]]),
	authors: new Map([["frank herbert", { weight: 1, because: "Dune" }]]),
};

const owned = { titles: new Set<string>(), series: new Set<string>() };

const candidate = (id: string, extra: Partial<Candidate> = {}): Candidate => ({
	id,
	title: id,
	alternativeTitles: [],
	authors: ["Someone"],
	genres: [],
	moods: [],
	rating: 4,
	ratingsCount: 1000,
	cover: null,
	pages: 300,
	releaseYear: 2020,
	seriesName: null,
	seriesPosition: null,
	isCompilation: false,
	...extra,
});

test("ranks the better fit first and explains it", () => {
	const result = rankSuggestions(
		[
			candidate("weak", { genres: ["fantasy"] }),
			candidate("strong", {
				genres: ["fantasy"],
				moods: ["adventurous"],
			}),
		],
		profile,
		owned,
	);

	assert.deepEqual(
		result.map((item) => item.id),
		["strong", "weak"],
	);
	assert.match(result[0]?.reason ?? "", /adventurous like Dune/);
});

test("explains a same-author match", () => {
	const [first] = rankSuggestions(
		[candidate("x", { authors: ["Frank Herbert"] })],
		{ ...profile, genres: new Map(), moods: new Map() },
		owned,
	);

	assert.equal(first?.reason, "Same author as Dune");
});

test("skips books the reader already has, case and accents aside", () => {
	const result = rankSuggestions(
		[candidate("Dúne", { genres: ["fantasy"] })],
		profile,
		{ ...owned, titles: new Set(["dune"]) },
	);

	assert.deepEqual(result, []);
});

test("skips compilations, thin ratings and books that do not fit", () => {
	const result = rankSuggestions(
		[
			candidate("box", { genres: ["fantasy"], isCompilation: true }),
			candidate("thin", { genres: ["fantasy"], ratingsCount: 3 }),
			candidate("offtopic", { genres: ["cookbook"] }),
		],
		profile,
		owned,
	);

	assert.deepEqual(result, []);
});

test("suggests book one of a series, not a later volume", () => {
	const result = rankSuggestions(
		[
			candidate("one", {
				genres: ["fantasy"],
				seriesName: "Saga",
				seriesPosition: 1,
			}),
			candidate("two", {
				genres: ["fantasy"],
				seriesName: "Saga",
				seriesPosition: 2,
			}),
		],
		profile,
		owned,
	);

	assert.deepEqual(
		result.map((item) => item.id),
		["one"],
	);
});

test("skips every book of a series the reader is already in", () => {
	const result = rankSuggestions(
		[
			candidate("two", {
				genres: ["fantasy"],
				seriesName: "Saga",
				seriesPosition: 2,
			}),
			candidate("one", {
				genres: ["fantasy"],
				seriesName: "Saga",
				seriesPosition: 1,
			}),
		],
		profile,
		{ ...owned, series: new Set(["saga"]) },
	);

	assert.deepEqual(result, []);
});

test("skips a book the reader has under another title", () => {
	const fromAlternative = rankSuggestions(
		[
			candidate("The Blade Itself", {
				genres: ["fantasy"],
				alternativeTitles: ["La voz de las espadas"],
			}),
		],
		profile,
		{ ...owned, titles: new Set(titleKeys("La voz de las espadas")) },
	);
	const fromSplitTitle = rankSuggestions(
		[candidate("The Blade Itself", { genres: ["fantasy"] })],
		profile,
		{ ...owned, titles: new Set(titleKeys("La voz / The Blade Itself")) },
	);

	assert.deepEqual(fromAlternative, []);
	assert.deepEqual(fromSplitTitle, []);
});

test("keeps few books from one author or series", () => {
	const books = [1, 2, 3, 4].map((n) =>
		candidate(`a${n}`, { authors: ["Same Author"], genres: ["fantasy"] }),
	);
	const sagas = [1, 2].map((n) =>
		candidate(`s${n}`, {
			authors: [`Author ${n}`],
			genres: ["fantasy"],
			seriesName: "Saga",
			seriesPosition: 1,
		}),
	);

	const result = rankSuggestions([...books, ...sagas], profile, owned);

	assert.equal(
		result.filter((item) => item.author === "Same Author").length,
		2,
	);
	assert.equal(result.filter((item) => item.seriesName === "Saga").length, 1);
});

test("drops duplicates and respects the limit", () => {
	const result = rankSuggestions(
		[
			candidate("same", { genres: ["fantasy"] }),
			candidate("Same", { genres: ["fantasy"] }),
			candidate("other", { genres: ["fantasy"] }),
		],
		profile,
		owned,
		2,
	);

	assert.equal(result.length, 2);
	assert.equal(new Set(result.map((item) => item.title.toLowerCase())).size, 2);
});

test("names the book that is most alike in the reason", () => {
	const withSources: TasteProfile = {
		...profile,
		sources: [
			{
				title: "Cozy One",
				genres: ["romance"],
				moods: ["cozy"],
				authors: [],
				weight: 1,
			},
			{
				title: "Space Epic",
				genres: ["fantasy"],
				moods: ["adventurous"],
				authors: [],
				weight: 0.5,
			},
		],
	};

	const [first] = rankSuggestions(
		[candidate("x", { genres: ["fantasy"], moods: ["adventurous"] })],
		withSources,
		owned,
	);

	assert.match(first?.reason ?? "", /like Space Epic/);
});
