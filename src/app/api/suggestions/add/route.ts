import z from "zod";
import { getCurrentUserId } from "@/features/auth/server/getCurrentUserId";
import { addSuggestedBookSchema } from "@/features/suggestions/schemas/suggestions.schema";
import { addSuggestedBook } from "@/features/suggestions/server/addSuggestedBook";
import { ApiResponseHelper } from "@/lib/api/apiResponse";
import { UnauthorizedError } from "@/lib/errors/UnauthorizedError";

export async function POST(request: Request) {
	try {
		const userId = await getCurrentUserId();
		if (!userId) {
			return ApiResponseHelper.handle(new UnauthorizedError());
		}

		const payload = addSuggestedBookSchema.safeParse(await request.json());

		if (!payload.success) {
			return ApiResponseHelper.error(
				"Invalid suggestion.",
				"BAD_REQUEST",
				400,
				z.treeifyError(payload.error),
			);
		}

		const book = await addSuggestedBook({ userId, ...payload.data });

		return ApiResponseHelper.success(book.id, 201);
	} catch (error) {
		return ApiResponseHelper.handle(error);
	}
}
