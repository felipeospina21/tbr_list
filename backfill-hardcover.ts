import { config } from "dotenv";

// Load env before modules that read process.env at import time.
config({ path: ".env.local" });

const dryRun = !process.argv.includes("--apply");

const main = async () => {
	const { backfillHardcoverData } = await import(
		"./src/features/readingList/server/commands/backfillHardcoverData"
	);
	const summary = await backfillHardcoverData({ dryRun });

	console.log(
		`${dryRun ? "Dry run" : "Done"}: ${summary.updated} ${dryRun ? "to update" : "updated"}, ${summary.unmatched} unmatched, ${summary.failed} failed.`,
	);
	if (dryRun) console.log("Run with --apply to write changes.");
	process.exit(summary.failed > 0 ? 1 : 0);
};

main();
