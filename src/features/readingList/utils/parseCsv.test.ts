import assert from "node:assert/strict";
import test from "node:test";

import { parseCsv } from "./parseCsv";

test("splits fields and tracks line numbers, skipping blank lines", () => {
	const records = parseCsv("a,b\n\n1,2\r\n3,4");

	assert.deepEqual(records, [
		{ line: 1, fields: ["a", "b"] },
		{ line: 3, fields: ["1", "2"] },
		{ line: 4, fields: ["3", "4"] },
	]);
});

test("handles commas, escaped quotes and newlines inside quotes", () => {
	const records = parseCsv('t,a\n"Hello, ""World""","Line1\nLine2"\nx,y');

	assert.deepEqual(records[1]?.fields, ['Hello, "World"', "Line1\nLine2"]);
	assert.equal(records[2]?.line, 4);
});

test("keeps empty fields and strips a BOM", () => {
	assert.deepEqual(parseCsv("\uFEFFa,b,c\n1,,3")[1]?.fields, ["1", "", "3"]);
});
