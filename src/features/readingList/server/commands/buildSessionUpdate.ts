import type { ReadingListType } from "../../types";

/**
 * Dates for the reading session when a book moves to `targetListType`.
 * Dates the move does not touch stay as they are (`undefined`), so a finished
 * book keeps the day it was started and reading time can be worked out.
 * Dates that no longer apply are cleared. Progress restarts when a book is
 * started or sent back to TBR, is full when finished, and stays when dropped.
 */
export function buildSessionUpdate(
	targetListType: ReadingListType,
	now = new Date(),
) {
	switch (targetListType) {
		case "to_be_read":
			return {
				status: targetListType,
				addedToTbrAt: now,
				startedReadingAt: null,
				finishedAt: null,
				dnfAt: null,
				progressPercent: null,
			};
		case "reading":
			return {
				status: targetListType,
				startedReadingAt: now,
				finishedAt: null,
				dnfAt: null,
				progressPercent: null,
			};
		case "finished":
			return {
				status: targetListType,
				finishedAt: now,
				dnfAt: null,
				progressPercent: 100,
			};
		case "did_not_finish":
			return { status: targetListType, dnfAt: now, finishedAt: null };
	}
}
