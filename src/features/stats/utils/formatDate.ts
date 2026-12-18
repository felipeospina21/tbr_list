const pad = (value: number) => String(value).padStart(2, "0");

/** dd/mm/yyyy, in local time. */
export function formatDate(date: Date): string {
	return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}
