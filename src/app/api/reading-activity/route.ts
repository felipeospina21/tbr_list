import { unauthorized } from "next/navigation";
import { getCurrentUserId } from "@/features/auth/server/getCurrentUserId";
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
