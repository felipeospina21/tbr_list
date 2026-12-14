import assert from "node:assert/strict";
import test from "node:test";

import { normalizeGenres } from "./genres";

test("maps aliases, drops duplicates and keeps order", () => {
	assert.deepEqual(
		normalizeGenres([" Fantasy", "Sci-fi", "Science Fiction", "fantasy", "litrpg", "War"]),
		["Fantasy", "Science Fiction", "LitRPG", "War"],
	);
	assert.deepEqual(normalizeGenres(undefined), []);
});
