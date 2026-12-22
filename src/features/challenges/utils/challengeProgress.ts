/** 0 to 100, capped once the goal is met. */
export function getChallengePercent(finished: number, goal: number): number {
	if (goal <= 0) return 0;
	return Math.min(100, Math.round((finished / goal) * 100));
}
