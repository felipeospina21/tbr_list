import { MONTH_LABELS } from "./readingActivity";

/** "3 Mar 2026", or "3 Mar" without the year. Day first, in local time. */
export function formatDate(date: Date, withYear = true): string {
	const dayAndMonth = `${date.getDate()} ${MONTH_LABELS[date.getMonth()]}`;
	return withYear ? `${dayAndMonth} ${date.getFullYear()}` : dayAndMonth;
}
