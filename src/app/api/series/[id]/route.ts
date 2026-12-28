import z from "zod";
import { getCurrentUserId } from "@/features/auth/server/getCurrentUserId";
import { fetchHardcoverSeries } from "@/features/series/server/fetchHardcoverSeries";
import { ApiResponseHelper } from "@/lib/api/apiResponse";
import { UnauthorizedError } from "@/lib/errors/UnauthorizedError";

const seriesIdSchema = z.coerce.number().int().positive();
const languageSchema = z
	.string()
	.regex(/^[a-z]{2}$/)
	.nullable();

export async function GET(
	request: Request,
	{ params }: { params: Promise<{ id: string }> },
) {
	try {
		const userId = await getCurrentUserId();
		if (!userId) {
			return ApiResponseHelper.handle(new UnauthorizedError());
		}

		const id = seriesIdSchema.safeParse((await params).id);
		if (!id.success) {
			return ApiResponseHelper.error("Invalid series id.", "BAD_REQUEST", 400);
		}

		const language = languageSchema.safeParse(
			new URL(request.url).searchParams.get("lang"),
		);
		if (!language.success) {
			return ApiResponseHelper.error("Invalid language.", "BAD_REQUEST", 400);
		}

		const series = await fetchHardcoverSeries(id.data, language.data);
		if (!series) {
			return ApiResponseHelper.error("Series not found.", "NOT_FOUND", 404);
		}

		return ApiResponseHelper.success(series, 200);
	} catch (error) {
		return ApiResponseHelper.handle(error);
	}
}
