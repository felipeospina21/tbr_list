import assert from "node:assert/strict";
import test from "node:test";

import { describeFilters } from "./listFilterLabels";
import { EMPTY_FILTERS } from "./listFilters";

test("labels a finished year and ranges", () => {
	const describe = (extra: object) =>
		describeFilters({ ...EMPTY_FILTERS, ...extra });

	assert.deepEqual(describe({ finishedYear: 2025 }), ["2025"]);
	assert.deepEqual(
		describe({ finishedFrom: "2025-01-03", finishedTo: "2025-03-09" }),
		["3 Jan 2025 - 9 Mar 2025"],
	);
	assert.deepEqual(describe({ finishedFrom: "2025-01-03" }), [
		"From 3 Jan 2025",
	]);
	assert.deepEqual(describe({ finishedTo: "2025-03-09" }), [
		"Until 9 Mar 2025",
	]);
});
