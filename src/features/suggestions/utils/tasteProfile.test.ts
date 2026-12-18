import assert from "node:assert/strict";
import test from "node:test";

import type { LibraryRow } from "../types/suggestions.types";
import { buildTasteProfile, topTags } from "./buildTasteProfile";
import { selectTasteSources } from "./selectTasteSources";

const row = (
	id: string,
	list: LibraryRow["list"],
	extra: Partial<LibraryRow> = {},
): LibraryRow => ({
	id,
	title: id,
	author: "Author",
	seriesName: null,
	list,
	position: 1,
	finishedAt: null,
	genres: [],
	moods: [],
	...extra,
});

const day = (d: number) => new Date(2026, 0, d);

test("takes the latest finished books, newest first, and ignores dropped ones", () => {
	const rows = [
		row("old", "finished", { finishedAt: day(1) }),
		row("new", "finished", { finishedAt: day(20) }),
		row("dropped", "did_not_finish"),
	];

	const sources = selectTasteSources(rows);

	assert.deepEqual(
		sources.map((source) => source.title),
		["new", "old"],
	);
	assert.ok(sources[0] && sources[1] && sources[0].weight > sources[1].weight);
});

test("limits finished books to the window", () => {
	const rows = Array.from({ length: 14 }, (_, i) =>
		row(`b${i}`, "finished", { finishedAt: day(i + 1) }),
	);

	assert.equal(selectTasteSources(rows).length, 10);
});

test("puts undated finished books after dated ones", () => {
	const rows = [
		row("undated", "finished", { position: 9 }),
		row("dated", "finished", { finishedAt: day(3), position: 1 }),
	];

	assert.deepEqual(
		selectTasteSources(rows).map((source) => source.title),
		["dated", "undated"],
	);
});

test("counts reading and TBR books less than finished ones", () => {
	const sources = selectTasteSources([
		row("done", "finished", { finishedAt: day(1) }),
		row("now", "reading"),
		row("later", "to_be_read"),
	]);
	const weight = (title: string) =>
		sources.find((source) => source.title === title)?.weight ?? 0;

	assert.ok(weight("done") > weight("now"));
	assert.ok(weight("now") > weight("later"));
});

test("weights the main genre above the others and names the best book", () => {
	const profile = buildTasteProfile([
		{
			title: "A",
			finished: true,
			genres: ["Fantasy", "Adventure"],
			moods: ["Dark", "dark"],
			authors: ["jane doe"],
			weight: 1,
		},
		{
			title: "B",
			finished: true,
			genres: ["Fantasy"],
			moods: ["cozy"],
			authors: ["jane doe"],
			weight: 0.5,
		},
	]);

	assert.equal(profile.genres.get("fantasy")?.weight, 1.5);
	assert.equal(profile.genres.get("adventure")?.weight, 0.4);
	assert.equal(profile.genres.get("fantasy")?.because, "A");
	assert.equal(profile.moods.get("dark")?.weight, 1);
	assert.equal(profile.authors.get("jane doe")?.weight, 1.5);
	assert.deepEqual(topTags(profile.genres, 1), ["fantasy"]);
});
