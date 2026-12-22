import { readFileSync } from "node:fs";
import { config } from "dotenv";

// Load env before modules that read process.env at import time.
config({ path: ".env.local" });

const args = process.argv.slice(2);
const dryRun = !args.includes("--apply");
const filePath = args.find((arg) => !arg.startsWith("--"));
const userId = process.env.BACKFILL_USER_ID;

const main = async () => {
	if (!filePath) {
		console.error(
			"Usage: pnpm db:backfill:past-reads path/to/file.csv [--apply]",
		);
		process.exit(1);
	}
	if (!userId) {
		console.error("BACKFILL_USER_ID is not set (add it to .env.local).");
		process.exit(1);
	}

	const { backfillPastReads, PastReadsCsvInvalidError } = await import(
		"./src/features/readingList/server/commands/backfillPastReads"
	);
	const { formatPastReadsReport } = await import(
		"./src/features/readingList/utils/formatPastReadsReport"
	);

	try {
		const { results, duplicates, summary } = await backfillPastReads({
			csvText: readFileSync(filePath, "utf8"),
			userId,
			dryRun,
			deps: { log: console.log },
		});

		if (dryRun) {
			for (const line of formatPastReadsReport(results, duplicates)) {
				console.log(line);
			}
		} else {
			for (const d of duplicates) {
				console.log(
					`line ${d.line}: ${d.title} - ${d.author}: skipped (duplicate in CSV)`,
				);
			}
		}

		console.log(
			`\n${dryRun ? "Dry run" : "Done"}: ${dryRun ? summary.toAdd : summary.added} ${dryRun ? "to add" : "added"}, ${summary.skipped} skipped (already in your lists), ${summary.unmatched} unmatched, ${summary.failed} failed.`,
		);
		if (dryRun) console.log("Run with --apply to write changes.");
		process.exit(summary.failed > 0 ? 1 : 0);
	} catch (error) {
		if (error instanceof PastReadsCsvInvalidError) {
			console.error(`${error.message}\nNothing was written.`);
		} else {
			console.error(error);
		}
		process.exit(1);
	}
};

main();
