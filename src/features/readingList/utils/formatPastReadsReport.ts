const MONTHS = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec",
];

type ReportItem = {
	row: { line: number; year: number; title: string; author: string };
	slot: { month: number; finishedAt: Date };
	outcome: string;
	detail?: string;
};

/** Dry run report: a table per year, then skipped and unmatched lists. */
export function formatPastReadsReport(
	results: readonly ReportItem[],
	duplicates: readonly { line: number; title: string; author: string }[],
): string[] {
	const lines: string[] = [];
	const planned = results.filter((r) => r.outcome === "planned");

	for (const year of [...new Set(planned.map((r) => r.row.year))].sort()) {
		lines.push(`\n${year}`);
		lines.push("  Month  Finished    Book");
		for (const r of planned.filter((p) => p.row.year === year)) {
			const month = MONTHS[r.slot.month - 1] ?? "?";
			const day = r.slot.finishedAt.toISOString().slice(0, 10);
			lines.push(`  ${month}    ${day}  ${r.row.title} - ${r.row.author}`);
		}
	}

	const skipped = results.filter((r) => r.outcome === "skipped");
	if (skipped.length + duplicates.length > 0) {
		lines.push("\nSkipped (already in your lists):");
		for (const r of skipped) {
			lines.push(`  line ${r.row.line}: ${r.row.title} - ${r.row.author}`);
		}
		for (const d of duplicates) {
			lines.push(
				`  line ${d.line}: ${d.title} - ${d.author} (duplicate in CSV)`,
			);
		}
	}

	const unmatched = results.filter((r) => r.outcome === "unmatched");
	if (unmatched.length > 0) {
		lines.push("\nUnmatched (no confident match):");
		for (const r of unmatched) {
			lines.push(`  line ${r.row.line}: ${r.row.title} - ${r.row.author}`);
		}
	}

	const failed = results.filter((r) => r.outcome === "failed");
	if (failed.length > 0) {
		lines.push("\nFailed:");
		for (const r of failed) {
			lines.push(`  line ${r.row.line}: ${r.row.title} (${r.detail})`);
		}
	}

	return lines;
}
