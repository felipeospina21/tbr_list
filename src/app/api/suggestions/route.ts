import { getCurrentUserId } from "@/features/auth/server/getCurrentUserId";
import { getSuggestions } from "@/features/suggestions/server/getSuggestions";
import type { Suggestion } from "@/features/suggestions/types/suggestions.types";
import { ApiResponseHelper } from "@/lib/api/apiResponse";
import { UnauthorizedError } from "@/lib/errors/UnauthorizedError";

export type FetchSuggestions = Suggestion[];

export async function GET() {
	try {
		const userId = await getCurrentUserId();
		if (!userId) {
			return ApiResponseHelper.handle(new UnauthorizedError());
		}

		return ApiResponseHelper.success<FetchSuggestions>(
			await getSuggestions(userId),
			200,
		);
	} catch (error) {
		return ApiResponseHelper.handle(error);
	}
}
