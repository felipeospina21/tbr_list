import { unauthorized } from "next/navigation";
import z from "zod";
import { getCurrentUserId } from "@/features/auth/server/getCurrentUserId";
import { updateSessionDates } from "@/features/readingList/server/commands/updateSessionDates";
import { updateSessionDatesSchema } from "@/features/stats/schemas/updateSessionDates.schema";
import {
	getReadingActivity,
	type ReadingActivityEntry,
} from "@/features/stats/server/getReadingActivity";
import { ApiResponseHelper } from "@/lib/api/apiResponse";
import { withRetry } from "@/lib/api/withRetry";

export type FetchReadingActivity = ReadingActivityEntry[];

export async function GET() {
	try {
		const userId = await getCurrentUserId();
		if (!userId) {
			return unauthorized();
		}

		const activity = await withRetry(() => getReadingActivity(userId));

		return ApiResponseHelper.success<FetchReadingActivity>(activity, 200);
	} catch (error) {
		return ApiResponseHelper.handle(error);
	}
}

export async function PATCH(request: Request) {
	try {
		const userId = await getCurrentUserId();
		if (!userId) {
			return unauthorized();
		}

		const payload = updateSessionDatesSchema.safeParse(await request.json());

		if (!payload.success) {
			return ApiResponseHelper.error(
				"Invalid dates.",
				"BAD_REQUEST",
				400,
				z.treeifyError(payload.error),
			);
		}

		await updateSessionDates({
			userId,
			bookId: payload.data.bookId,
			startedReadingAt: payload.data.startedReadingAt
				? new Date(payload.data.startedReadingAt)
				: null,
			endedAt: payload.data.endedAt ? new Date(payload.data.endedAt) : null,
		});

		return ApiResponseHelper.success({ bookId: payload.data.bookId }, 200);
	} catch (error) {
		return ApiResponseHelper.handle(error);
	}
}
