import z from "zod";
import { getCurrentUserId } from "@/features/auth/server/getCurrentUserId";
import { dismissSuggestionSchema } from "@/features/suggestions/schemas/suggestions.schema";
import { dismissSuggestion } from "@/features/suggestions/server/dismissals";
import { ApiResponseHelper } from "@/lib/api/apiResponse";
import { UnauthorizedError } from "@/lib/errors/UnauthorizedError";

export async function POST(request: Request) {
	try {
		const userId = await getCurrentUserId();
		if (!userId) {
			return ApiResponseHelper.handle(new UnauthorizedError());
		}

		const payload = dismissSuggestionSchema.safeParse(await request.json());

		if (!payload.success) {
			return ApiResponseHelper.error(
				"Invalid suggestion.",
				"BAD_REQUEST",
				400,
				z.treeifyError(payload.error),
			);
		}

		await dismissSuggestion(userId, payload.data.bookId);

		return ApiResponseHelper.success({ bookId: payload.data.bookId }, 200);
	} catch (error) {
		return ApiResponseHelper.handle(error);
	}
}
