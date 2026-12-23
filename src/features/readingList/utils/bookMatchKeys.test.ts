import assert from "node:assert/strict";
import test from "node:test";

import { bookMatchKeys, titleAuthorKey } from "./bookMatchKeys";

test("title and author keys ignore case, accents and punctuation", () => {
	assert.equal(
		titleAuthorKey(
			"  El Amor, en los Tiempos del Cólera ",
			"G. García Márquez",
		),
		titleAuthorKey("el amor en los tiempos del colera", "g garcia marquez"),
	);
});

test("includes id and normalized ISBN keys when present", () => {
	const keys = bookMatchKeys({
		id: "abc",
		isbn13: "978-0-441-01359-3",
		title: "Dune",
		author: "Frank Herbert",
	});

	assert.ok(keys.includes("id:abc"));
	assert.ok(keys.includes("isbn:9780441013593"));
});
