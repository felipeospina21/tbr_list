/**
 * Day numbers of a month laid out in weeks starting on Monday. Days outside
 * the month are null. `month` is 0-11.
 */
export function getMonthGrid(year: number, month: number): (number | null)[][] {
	const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
	const dayCount = new Date(year, month + 1, 0).getDate();

	const cells: (number | null)[] = [
		...Array.from({ length: firstWeekday }, () => null),
		...Array.from({ length: dayCount }, (_, i) => i + 1),
	];
	while (cells.length % 7 !== 0) cells.push(null);

	return Array.from({ length: cells.length / 7 }, (_, week) =>
		cells.slice(week * 7, week * 7 + 7),
	);
}
