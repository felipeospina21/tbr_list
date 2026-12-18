import { unauthorized } from "next/navigation";
import z from "zod";
import { getCurrentUserId } from "@/features/auth/server/getCurrentUserId";
import { updateReadingProgress } from "@/features/readingList/server/commands/updateReadingProgress";
import { updateReadingProgressSchema } from "@/features/stats/schemas/updateReadingProgress.schema";
import { ApiResponseHelper } from "@/lib/api/apiResponse";

export async function PATCH(request: Request) {
	try {
		const userId = await getCurrentUserId();
		if (!userId) {
			return unauthorized();
		}

		const payload = updateReadingProgressSchema.safeParse(await request.json());

		if (!payload.success) {
			return ApiResponseHelper.error(
				"Invalid progress.",
				"BAD_REQUEST",
				400,
				z.treeifyError(payload.error),
			);
		}

		await updateReadingProgress({ userId, ...payload.data });

		return ApiResponseHelper.success({ bookId: payload.data.bookId }, 200);
	} catch (error) {
		return ApiResponseHelper.handle(error);
	}
}
