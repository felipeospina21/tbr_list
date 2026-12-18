import assert from "node:assert/strict";
import test from "node:test";

import { formatDate } from "./formatDate";

test("formats as dd/mm/yyyy with zero padding", () => {
	assert.equal(formatDate(new Date(2026, 2, 3, 12)), "03/03/2026");
	assert.equal(formatDate(new Date(2026, 11, 25, 12)), "25/12/2026");
});
