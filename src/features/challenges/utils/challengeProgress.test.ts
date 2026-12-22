import assert from "node:assert/strict";
import test from "node:test";

import { getChallengePercent } from "./challengeProgress";

test("rounds progress", () => {
	assert.equal(getChallengePercent(1, 3), 33);
});

test("caps at 100", () => {
	assert.equal(getChallengePercent(12, 10), 100);
});

test("handles a zero goal", () => {
	assert.equal(getChallengePercent(1, 0), 0);
});
