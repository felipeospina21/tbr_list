import assert from "node:assert/strict";
import test from "node:test";

import { buildSessionUpdate } from "./buildSessionUpdate";

const now = new Date("2026-03-01T10:00:00Z");

test("finishing a book keeps the date it was started", () => {
	const update = buildSessionUpdate("finished", now);

	assert.equal(update.finishedAt, now);
	assert.equal(update.dnfAt, null);
	assert.equal("startedReadingAt" in update, false);
});

test("dropping a book keeps the date it was started", () => {
	const update = buildSessionUpdate("did_not_finish", now);

	assert.equal(update.dnfAt, now);
	assert.equal(update.finishedAt, null);
	assert.equal("startedReadingAt" in update, false);
});

test("starting a book again clears the end dates", () => {
	const update = buildSessionUpdate("reading", now);

	assert.equal(update.startedReadingAt, now);
	assert.equal(update.finishedAt, null);
	assert.equal(update.dnfAt, null);
});

test("moving back to TBR clears every progress date", () => {
	const update = buildSessionUpdate("to_be_read", now);

	assert.equal(update.addedToTbrAt, now);
	assert.equal(update.startedReadingAt, null);
	assert.equal(update.finishedAt, null);
	assert.equal(update.dnfAt, null);
});

test("progress is full when finished and restarts with a new start", () => {
	assert.equal(buildSessionUpdate("finished", now).progressPercent, 100);
	assert.equal(buildSessionUpdate("reading", now).progressPercent, null);
	assert.equal(buildSessionUpdate("to_be_read", now).progressPercent, null);
});

test("dropping a book keeps its progress", () => {
	assert.equal(
		"progressPercent" in buildSessionUpdate("did_not_finish", now),
		false,
	);
});
