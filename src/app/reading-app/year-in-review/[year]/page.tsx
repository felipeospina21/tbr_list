import { notFound } from "next/navigation";
import { YearInReview } from "@/features/yearInReview/components/YearInReview";

interface YearInReviewPageProps {
	params: Promise<{ year: string }>;
}

export default async function YearInReviewPage({
	params,
}: YearInReviewPageProps) {
	const { year } = await params;
	if (!/^\d{4}$/.test(year)) notFound();

	return <YearInReview year={Number(year)} />;
}
