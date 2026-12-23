import {
	type PastReadRow,
	pastReadRowSchema,
} from "../schemas/pastReads.schema";
import { parseCsv } from "./parseCsv";

export type ParsedPastRead = PastReadRow & { line: number };
export type PastReadsCsvError = { line: number; message: string };

const REQUIRED_COLUMNS = ["year", "title", "author"];

/** Validates every row; the caller must not write anything if errors exist. */
export function parsePastReadsCsv(text: string): {
	rows: ParsedPastRead[];
	errors: PastReadsCsvError[];
} {
	const [header, ...records] = parseCsv(text);
	if (!header) {
		return { rows: [], errors: [{ line: 1, message: "The file is empty." }] };
	}

	const columns = header.fields.map((name) => name.trim().toLowerCase());
	const missing = REQUIRED_COLUMNS.filter((name) => !columns.includes(name));
	if (missing.length > 0) {
		return {
			rows: [],
			errors: [
				{
					line: header.line,
					message: `Missing required column(s): ${missing.join(", ")}.`,
				},
			],
		};
	}

	const rows: ParsedPastRead[] = [];
	const errors: PastReadsCsvError[] = [];

	for (const { line, fields } of records) {
		const raw = Object.fromEntries(
			columns.map((name, i) => [name, fields[i] ?? ""]),
		);
		const result = pastReadRowSchema.safeParse(raw);

		if (result.success) {
			rows.push({ ...result.data, line });
		} else {
			errors.push({
				line,
				message: result.error.issues
					.map((issue) => `${issue.path.join(".")}: ${issue.message}`)
					.join("; "),
			});
		}
	}

	return { rows, errors };
}
