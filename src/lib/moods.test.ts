import assert from "node:assert/strict";
import test from "node:test";

import { normalizeMoods } from "./moods";

test("normalizeMoods lowercases, trims and drops duplicates in order", () => {
	assert.deepEqual(normalizeMoods([" Dark ", "dark", "Hopeful", "", "DARK"]), [
		"dark",
		"hopeful",
	]);
});

test("normalizeMoods handles undefined", () => {
	assert.deepEqual(normalizeMoods(undefined), []);
});
