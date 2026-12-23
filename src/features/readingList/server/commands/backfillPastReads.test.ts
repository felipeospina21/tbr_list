import assert from "node:assert/strict";
import test from "node:test";

import type { SearchBook } from "@/features/search/types/search.types";
import { backfillPastReads } from "./backfillPastReads";

const now = new Date("2026-06-15T10:00:00Z");

const book = (title: string, author: string): SearchBook =>
	({
		id: `id-${title}`,
		title,
		author,
		isbn10: null,
		isbn13: null,
	}) as SearchBook;

const catalog = [book("Dune", "Frank Herbert"), book("Emma", "Jane Austen")];

function setup(owned: { title: string; author: string }[] = []) {
	const added: string[] = [];
	const sessions: {
		startedReadingAt?: Date | null;
		finishedAt?: Date | null;
	}[] = [];
	const deps = {
		now,
		searchFn: async (query: string) => ({
			results: catalog.filter((b) => query.includes(b.title)),
		}),
		addFn: (async ({ book: b }: { book: SearchBook }) => {
			added.push(b.title);
			return { id: b.id };
		}) as never,
		upsertSessionFn: (async (input: never) => {
			sessions.push(input);
		}) as never,
		loadOwnedBooksFn: async () => owned,
	};
	return { added, sessions, deps };
}

const csv =
	"year,title,author\n2020,Dune,Frank Herbert\n2020,Emma,Jane Austen\n2020,Nope,Nobody\n2020,dune,frank herbert";

test("dry run plans, reports unmatched and duplicates, writes nothing", async () => {
	const { added, sessions, deps } = setup();
	const out = await backfillPastReads({
		csvText: csv,
		userId: "u",
		dryRun: true,
		deps,
	});

	assert.deepEqual(added, []);
	assert.deepEqual(sessions, []);
	assert.equal(out.summary.toAdd, 2);
	assert.equal(out.summary.unmatched, 1);
	assert.equal(out.duplicates.length, 1);
});

test("apply adds as finished with the exact computed dates", async () => {
	const { added, sessions, deps } = setup();
	await backfillPastReads({ csvText: csv, userId: "u", dryRun: false, deps });

	assert.deepEqual(added, ["Dune", "Emma"]);
	assert.equal(
		sessions[0]?.finishedAt?.toISOString(),
		"2020-01-05T12:00:00.000Z",
	);
	assert.equal(
		sessions[0]?.startedReadingAt?.toISOString(),
		"2019-12-26T12:00:00.000Z",
	);
});

test("books already in the user's lists are skipped", async () => {
	const { added, deps } = setup([{ title: "Dune", author: "Frank Herbert" }]);
	const out = await backfillPastReads({
		csvText: csv,
		userId: "u",
		dryRun: false,
		deps,
	});

	assert.deepEqual(added, ["Emma"]);
	assert.equal(out.results[0]?.outcome, "skipped");
});

test("one failure does not stop the rest", async () => {
	const { deps } = setup();
	let calls = 0;
	deps.addFn = (async () => {
		if (calls++ === 0) throw new Error("boom");
		return { id: "x" };
	}) as never;
	const out = await backfillPastReads({
		csvText: csv,
		userId: "u",
		dryRun: false,
		deps,
	});

	assert.equal(out.summary.failed, 1);
	assert.equal(out.summary.added, 1);
});

test("invalid rows abort before any lookup or write", async () => {
	const { added, deps } = setup();

	await assert.rejects(
		backfillPastReads({
			csvText: "year,title,author\nabc,Dune,Frank Herbert",
			userId: "u",
			dryRun: false,
			deps,
		}),
		/line 2/,
	);
	assert.deepEqual(added, []);
});
