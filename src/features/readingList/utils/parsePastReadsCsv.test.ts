import assert from "node:assert/strict";
import test from "node:test";

import { parsePastReadsCsv } from "./parsePastReadsCsv";

test("parses required and optional columns", () => {
	const { rows, errors } = parsePastReadsCsv(
		'year,title,author,isbn,month\n2021,"Dune, Part 1",Frank Herbert,978-0441013593,3\n2021,Emma,Jane Austen,,',
	);

	assert.deepEqual(errors, []);
	assert.equal(rows[0]?.title, "Dune, Part 1");
	assert.equal(rows[0]?.month, 3);
	assert.equal(rows[1]?.isbn, undefined);
	assert.equal(rows[1]?.month, undefined);
	assert.equal(rows[1]?.line, 3);
});

test("reports invalid rows with line numbers", () => {
	const { errors } = parsePastReadsCsv(
		"year,title,author,month\n2021,A,B,13\nabc,C,D,\n2021,,E,",
	);

	assert.deepEqual(
		errors.map((error) => error.line),
		[2, 3, 4],
	);
});

test("rejects a missing required column and future years", () => {
	assert.match(
		parsePastReadsCsv("year,title\n2020,A").errors[0]?.message ?? "",
		/author/,
	);
	assert.equal(
		parsePastReadsCsv("year,title,author\n2999,A,B").errors.length,
		1,
	);
});
