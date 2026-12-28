import assert from "node:assert/strict";
import test from "node:test";

import { shuffleBySeed } from "./shuffleBySeed";

const items = ["a", "b", "c", "d", "e", "f", "g", "h"];
const key = (item: string) => item;

test("keeps every item", () => {
	assert.deepEqual(shuffleBySeed(items, 1, key).sort(), items);
});

test("gives the same order for the same seed", () => {
	assert.deepEqual(shuffleBySeed(items, 7, key), shuffleBySeed(items, 7, key));
});

test("changes the order with the seed", () => {
	const orders = new Set(
		[1, 2, 3, 4, 5].map((seed) => shuffleBySeed(items, seed, key).join("")),
	);
	assert.ok(orders.size > 1);
});

test("removing an item keeps the others in order", () => {
	const full = shuffleBySeed(items, 3, key);
	const without = shuffleBySeed(
		items.filter((item) => item !== "c"),
		3,
		key,
	);
	assert.deepEqual(
		without,
		full.filter((item) => item !== "c"),
	);
});
