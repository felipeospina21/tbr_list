export type CsvRecord = { line: number; fields: string[] };

/**
 * Minimal RFC 4180 style parser: quoted fields, commas and newlines inside
 * quotes, "" as an escaped quote. Blank lines are skipped. `line` is the
 * 1-based line where each record starts.
 */
export function parseCsv(text: string): CsvRecord[] {
	const records: CsvRecord[] = [];
	let fields: string[] = [];
	let field = "";
	let inQuotes = false;
	let line = 1;
	let startLine = 1;

	const endRecord = () => {
		fields.push(field);
		if (fields.some((value) => value.trim() !== "")) {
			records.push({ line: startLine, fields });
		}
		fields = [];
		field = "";
	};

	const source = text.replace(/^\uFEFF/, "");
	for (let i = 0; i < source.length; i++) {
		const char = source[i];

		if (inQuotes) {
			if (char === '"' && source[i + 1] === '"') {
				field += '"';
				i++;
			} else if (char === '"') {
				inQuotes = false;
			} else {
				if (char === "\n") line++;
				field += char;
			}
		} else if (char === '"') {
			inQuotes = true;
		} else if (char === ",") {
			fields.push(field);
			field = "";
		} else if (char === "\n" || char === "\r") {
			if (char === "\r" && source[i + 1] === "\n") i++;
			endRecord();
			line++;
			startLine = line;
		} else {
			field += char;
		}
	}
	endRecord();

	return records;
}
