/** A stable 32-bit hash (FNV-1a) of a string. */
function hash(value: string) {
	let h = 0x811c9dc5;
	for (let i = 0; i < value.length; i++) {
		h ^= value.charCodeAt(i);
		h = Math.imul(h, 0x01000193);
	}
	return h >>> 0;
}

/**
 * Shuffles items in an order fixed by the seed: the same seed and keys give
 * the same order, so items keep their place across renders and removing one
 * does not reshuffle the rest.
 */
export function shuffleBySeed<T>(
	items: readonly T[],
	seed: number,
	getKey: (item: T) => string,
): T[] {
	return items
		.map((item) => ({ item, rank: hash(`${seed}:${getKey(item)}`) }))
		.sort((a, b) => a.rank - b.rank)
		.map(({ item }) => item);
}
