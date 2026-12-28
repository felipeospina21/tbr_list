import z from "zod";
import { getCurrentUserId } from "@/features/auth/server/getCurrentUserId";
import { addSeriesBookSchema } from "@/features/series/schemas/addSeriesBook.schema";
import { addSeriesBookToReadingList } from "@/features/series/server/addSeriesBookToReadingList";
import { ApiResponseHelper } from "@/lib/api/apiResponse";
import { UnauthorizedError } from "@/lib/errors/UnauthorizedError";

export async function POST(request: Request) {
	try {
		const userId = await getCurrentUserId();
		if (!userId) {
			return ApiResponseHelper.handle(new UnauthorizedError());
		}

		const payload = addSeriesBookSchema.safeParse(await request.json());

		if (!payload.success) {
			return ApiResponseHelper.error(
				"Invalid series book.",
				"BAD_REQUEST",
				400,
				z.treeifyError(payload.error),
			);
		}

		const book = await addSeriesBookToReadingList({ userId, ...payload.data });

		return ApiResponseHelper.success(book.id, 201);
	} catch (error) {
		return ApiResponseHelper.handle(error);
	}
}
