import z from "zod";
import { getCurrentUserId } from "@/features/auth/server/getCurrentUserId";
import {
	createChallengeSchema,
	deleteChallengeSchema,
} from "@/features/challenges/schemas/challenge.schema";
import {
	createChallenge,
	deleteChallenge,
	getChallengesWithProgress,
	InvalidSeriesChallengeError,
} from "@/features/challenges/server/challenges";
import type { ChallengeProgress } from "@/features/challenges/types/challenge.types";
import { resolveRange } from "@/features/challenges/utils/challengeProgress";
import { ApiResponseHelper } from "@/lib/api/apiResponse";
import { withRetry } from "@/lib/api/withRetry";
import { UnauthorizedError } from "@/lib/errors/UnauthorizedError";

export type FetchReadingChallenges = ChallengeProgress[];

export async function GET() {
	try {
		const userId = await getCurrentUserId();
		if (!userId) {
			return ApiResponseHelper.handle(new UnauthorizedError());
		}

		const challenges = await withRetry(() => getChallengesWithProgress(userId));

		return ApiResponseHelper.success<FetchReadingChallenges>(challenges, 200);
	} catch (error) {
		return ApiResponseHelper.handle(error);
	}
}

export async function POST(request: Request) {
	try {
		const userId = await getCurrentUserId();
		if (!userId) {
			return ApiResponseHelper.handle(new UnauthorizedError());
		}

		const payload = createChallengeSchema.safeParse(await request.json());

		if (!payload.success) {
			return ApiResponseHelper.error(
				"Invalid challenge.",
				"BAD_REQUEST",
				400,
				z.treeifyError(payload.error),
			);
		}

		const { type, period, goal, target, bookId } = payload.data;
		const range = resolveRange(
			period,
			payload.data.startDate,
			payload.data.endDate,
		);

		try {
			await createChallenge(userId, {
				type,
				period,
				goal,
				bookId,
				target: target || null,
				...range,
			});
		} catch (error) {
			if (error instanceof InvalidSeriesChallengeError) {
				return ApiResponseHelper.error(error.message, "BAD_REQUEST", 400);
			}
			throw error;
		}

		return ApiResponseHelper.success({ type, period, ...range }, 201);
	} catch (error) {
		return ApiResponseHelper.handle(error);
	}
}

export async function DELETE(request: Request) {
	try {
		const userId = await getCurrentUserId();
		if (!userId) {
			return ApiResponseHelper.handle(new UnauthorizedError());
		}

		const payload = deleteChallengeSchema.safeParse(await request.json());

		if (!payload.success) {
			return ApiResponseHelper.error(
				"Invalid challenge.",
				"BAD_REQUEST",
				400,
				z.treeifyError(payload.error),
			);
		}

		await deleteChallenge(userId, payload.data.id);

		return ApiResponseHelper.success({ id: payload.data.id }, 200);
	} catch (error) {
		return ApiResponseHelper.handle(error);
	}
}
