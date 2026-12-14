import assert from "node:assert/strict";
import test from "node:test";

import { toSeriesLanguage } from "./useFetchSeries";

test("converts Google language codes to ISO 639-1", () => {
	assert.equal(toSeriesLanguage("es"), "es");
	assert.equal(toSeriesLanguage("pt-BR"), "pt");
	assert.equal(toSeriesLanguage("EN"), "en");
});

test("ignores language names and empty values", () => {
	assert.equal(toSeriesLanguage("Spanish; Castilian"), null);
	assert.equal(toSeriesLanguage("English"), null);
	assert.equal(toSeriesLanguage(null), null);
});
