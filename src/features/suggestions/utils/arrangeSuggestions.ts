import { SLOT_PATTERN } from "../constants";
import type { Suggestion } from "../types/suggestions.types";

/**
 * Orders suggestions by the slot pattern (author, discovery, discovery,
 * author, discovery, ...), taking the best of each kind first. When a kind
 * runs out, the other kind fills its slots. Because it keeps the order within
 * each kind, dismissing a suggestion brings in the next one of the same kind.
 */
export function arrangeSuggestions(
	suggestions: readonly Suggestion[],
	count: number,
): Suggestion[] {
	const queues = {
		author: suggestions.filter((item) => item.kind === "author"),
		discovery: suggestions.filter((item) => item.kind === "discovery"),
	};
	const taken = { author: 0, discovery: 0 };
	const arranged: Suggestion[] = [];

	for (let slot = 0; slot < count; slot++) {
		const wanted = SLOT_PATTERN[slot % SLOT_PATTERN.length] ?? "discovery";
		const other = wanted === "author" ? "discovery" : "author";
		const kind = taken[wanted] < queues[wanted].length ? wanted : other;

		const next = queues[kind][taken[kind]];
		if (!next) break;

		taken[kind] += 1;
		arranged.push(next);
	}

	return arranged;
}
