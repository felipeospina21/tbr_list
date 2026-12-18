const pad = (value: number) => String(value).padStart(2, "0");

/** ISO instant to the `YYYY-MM-DD` an `<input type="date">` expects, in local time. */
export function toDateInput(iso: string | null): string {
	if (!iso) return "";

	const date = new Date(iso);
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * `YYYY-MM-DD` to an ISO instant at local noon, so the day does not shift
 * when the date is read back in another timezone.
 */
export function fromDateInput(value: string): string | null {
	const [year, month, day] = value.split("-").map(Number);
	if (!year || !month || !day) return null;

	return new Date(year, month - 1, day, 12).toISOString();
}
