import assert from "node:assert/strict";
import test from "node:test";

import type {
	Candidate,
	TasteProfile,
	TasteSource,
} from "../types/suggestions.types";
import { rankSuggestions, titleKeys } from "./rankSuggestions";

const source = (
	title: string,
	authors: string[],
	finished = true,
): TasteSource => ({
	title,
	finished,
	genres: ["fantasy"],
	moods: ["adventurous"],
	authors,
	weight: 1,
});

const profile: TasteProfile = {
	sources: [source("Dune", ["frank herbert"])],
	genres: new Map([["fantasy", { weight: 2, because: "Dune" }]]),
	moods: new Map([["adventurous", { weight: 2, because: "Dune" }]]),
	authors: new Map([["frank herbert", { weight: 1, because: "Dune" }]]),
};

const owned = { titles: new Set<string>(), series: new Set<string>() };

const candidate = (id: string, extra: Partial<Candidate> = {}): Candidate => ({
	id,
	title: id,
	alternativeTitles: [],
	authors: [`Author of ${id}`],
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

const fits = { genres: ["fantasy"], moods: ["adventurous"] };
const byFrank = { authors: ["Frank Herbert"] };

const kinds = (result: { id: string; kind: string }[]) =>
	result.map((item) => `${item.kind}:${item.id}`);

test("a liked author is an author suggestion, with that reason", () => {
	const [first] = rankSuggestions(
		[candidate("God Emperor", { ...fits, ...byFrank })],
		profile,
		owned,
	);

	assert.equal(first?.kind, "author");
	assert.equal(first?.reason, "Same author as Dune");
});

test("a new author is a discovery, explained by mood", () => {
	const [first] = rankSuggestions(
		[candidate("Hyperion", fits)],
		profile,
		owned,
	);

	assert.equal(first?.kind, "discovery");
	assert.match(first?.reason ?? "", /adventurous like Dune/);
});

test("discoveries skip authors finished recently, but not other known authors", () => {
	const recent = rankSuggestions(
		[candidate("x", { ...fits, authors: ["Frank Herbert"] })],
		{
			...profile,
			// Frank Herbert is only in the TBR, so he is new to the reader.
			sources: [source("Dune", ["frank herbert"], false)],
			authors: new Map(),
		},
		owned,
	);

	assert.equal(recent[0]?.kind, "discovery");

	const finished = rankSuggestions(
		[candidate("y", { ...fits, authors: ["Frank Herbert"] })],
		{ ...profile, authors: new Map() },
		owned,
	);

	assert.deepEqual(finished, []);
});

test("shows 2 author and 3 discovery suggestions, mixed in the slot order", () => {
	const wide: TasteProfile = {
		...profile,
		authors: new Map([
			["frank herbert", { weight: 2, because: "Dune" }],
			["ursula le guin", { weight: 1, because: "Earthsea" }],
			["third author", { weight: 0.5, because: "Other" }],
		]),
	};

	const result = rankSuggestions(
		[
			candidate("a1", { ...fits, authors: ["Frank Herbert"] }),
			candidate("a2", { ...fits, authors: ["Ursula Le Guin"] }),
			candidate("a3", { ...fits, authors: ["Third Author"] }),
			candidate("d1", fits),
			candidate("d2", fits),
			candidate("d3", fits),
			candidate("d4", fits),
		],
		wide,
		owned,
		5,
	);

	assert.deepEqual(
		result.map((item) => item.kind),
		["author", "discovery", "discovery", "author", "discovery"],
	);
});

test("puts the favourite authors first among author suggestions", () => {
	const wide: TasteProfile = {
		...profile,
		authors: new Map([
			["frank herbert", { weight: 3, because: "Dune" }],
			["ursula le guin", { weight: 1, because: "Earthsea" }],
		]),
	};

	const result = rankSuggestions(
		[
			candidate("minor", { ...fits, authors: ["Ursula Le Guin"] }),
			candidate("major", { ...fits, authors: ["Frank Herbert"] }),
		],
		wide,
		owned,
		5,
	).filter((item) => item.kind === "author");

	assert.deepEqual(
		result.map((item) => item.id),
		["major", "minor"],
	);
});

test("takes one book per author", () => {
	const result = rankSuggestions(
		[
			candidate("one", { ...fits, authors: ["Frank Herbert"] }),
			candidate("two", { ...fits, authors: ["Frank Herbert"] }),
		],
		profile,
		owned,
	);

	assert.equal(result.length, 1);
});

test("fills missing author slots with discoveries", () => {
	const result = rankSuggestions(
		["d1", "d2", "d3", "d4"].map((id) => candidate(id, fits)),
		profile,
		owned,
		5,
	);

	assert.equal(result.length, 4);
	assert.ok(result.every((item) => item.kind === "discovery"));
});

test("skips books the reader already has, case and accents aside", () => {
	const result = rankSuggestions([candidate("Dúne", fits)], profile, {
		...owned,
		titles: new Set(["dune"]),
	});

	assert.deepEqual(result, []);
});

test("skips a book the reader has under another title", () => {
	const fromAlternative = rankSuggestions(
		[
			candidate("The Blade Itself", {
				...fits,
				alternativeTitles: ["La voz de las espadas"],
			}),
		],
		profile,
		{ ...owned, titles: new Set(titleKeys("La voz de las espadas")) },
	);
	const fromSplitTitle = rankSuggestions(
		[candidate("The Blade Itself", fits)],
		profile,
		{ ...owned, titles: new Set(titleKeys("La voz / The Blade Itself")) },
	);

	assert.deepEqual(fromAlternative, []);
	assert.deepEqual(fromSplitTitle, []);
});

test("skips compilations, thin ratings and books that do not fit", () => {
	const result = rankSuggestions(
		[
			candidate("box", { ...fits, isCompilation: true }),
			candidate("thin", { ...fits, ratingsCount: 3 }),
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
			candidate("one", { ...fits, seriesName: "Saga", seriesPosition: 1 }),
			candidate("two", {
				...fits,
				authors: ["Other"],
				seriesName: "Saga",
				seriesPosition: 2,
			}),
		],
		profile,
		owned,
	);

	assert.deepEqual(kinds(result), ["discovery:one"]);
});

test("skips every book of a series the reader is already in", () => {
	const result = rankSuggestions(
		[candidate("one", { ...fits, seriesName: "Saga", seriesPosition: 1 })],
		profile,
		{ ...owned, series: new Set(["saga"]) },
	);

	assert.deepEqual(result, []);
});

test("takes one book per series", () => {
	const result = rankSuggestions(
		[1, 2].map((n) =>
			candidate(`s${n}`, {
				...fits,
				seriesName: "Saga",
				seriesPosition: 1,
			}),
		),
		profile,
		owned,
	);

	assert.equal(result.length, 1);
});

test("names the book that is most alike in the reason", () => {
	const withSources: TasteProfile = {
		...profile,
		sources: [
			{
				title: "Cozy One",
				finished: true,
				genres: ["romance"],
				moods: ["cozy"],
				authors: [],
				weight: 1,
			},
			{
				title: "Space Epic",
				finished: true,
				genres: ["fantasy"],
				moods: ["adventurous"],
				authors: [],
				weight: 0.5,
			},
		],
	};

	const [first] = rankSuggestions([candidate("x", fits)], withSources, owned);

	assert.match(first?.reason ?? "", /like Space Epic/);
});
