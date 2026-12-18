import type { ReadingListType } from "../../types";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface SessionDatesInput {
	status: ReadingListType;
	startedReadingAt: Date | null;
	/** Finished or dropped date, depending on the status. */
	endedAt: Date | null;
	now?: Date;
}

/**
 * Returns what is wrong with the dates, or null. A day of slack on "future"
 * covers dates picked as local noon by a client in a timezone ahead of ours.
 */
export function validateSessionDates({
	status,
	startedReadingAt,
	endedAt,
	now = new Date(),
}: SessionDatesInput): string | null {
	if (status === "to_be_read") {
		return "Books in the TBR list have no reading dates.";
	}

	const latest = now.getTime() + MS_PER_DAY;
	if (
		(startedReadingAt && startedReadingAt.getTime() > latest) ||
		(endedAt && endedAt.getTime() > latest)
	) {
		return "Dates cannot be in the future.";
	}

	if (status === "reading") return null;

	if (status === "finished" && !endedAt) {
		return "A finished book needs a finish date.";
	}

	if (startedReadingAt && endedAt && startedReadingAt > endedAt) {
		return "The start date must be on or before the end date.";
	}

	return null;
}
