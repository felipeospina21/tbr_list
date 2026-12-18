import { eq } from "drizzle-orm";
import { db } from "@/db/drizzle";
import { dismissedSuggestions } from "@/db/schema";

export async function getDismissedIds(userId: string): Promise<Set<string>> {
	const rows = await db
		.select({ id: dismissedSuggestions.hardcoverBookId })
		.from(dismissedSuggestions)
		.where(eq(dismissedSuggestions.userId, userId));

	return new Set(rows.map((row) => row.id));
}

export async function dismissSuggestion(userId: string, bookId: string) {
	await db
		.insert(dismissedSuggestions)
		.values({ userId, hardcoverBookId: bookId })
		.onConflictDoNothing();
}
