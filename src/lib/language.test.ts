import assert from "node:assert/strict";
import test from "node:test";

import { isTextInLanguage } from "./language";

test("tells Spanish from English prose", () => {
	const es = "Guardaos del Príncipe del Mal. A los nueve años vio cómo mataban a su madre y a su hermano en el camino.";
	const en = "Before the thorns taught me their sharp lessons and bled weakness from me, I had all the things a boy could want.";

	assert.equal(isTextInLanguage(es, "es"), true);
	assert.equal(isTextInLanguage(en, "es"), false);
	assert.equal(isTextInLanguage(en, "en"), true);
});

test("returns null when it cannot tell", () => {
	assert.equal(isTextInLanguage("Hola mundo", "es"), null);
	assert.equal(isTextInLanguage("Ein langer Text über etwas Wichtiges hier und dort", "de"), null);
});
