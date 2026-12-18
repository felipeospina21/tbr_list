import { redirect } from "next/navigation";
import { getServerSession } from "next-auth/next";
import type { FC, ReactNode } from "react";

import { getAuthOptions } from "@/auth";
import { ClientOnly } from "@/components/layout/ClientOnly";
import { Loader } from "@/components/layout/Loader";
import { PageSurface } from "@/components/layout/PageSurface";
import { NextSeriesBookPrompt } from "@/features/series/components/NextSeriesBookPrompt";
import { FinishReminder } from "@/features/stats/components/FinishReminder";
import styles from "./layout.module.css";

interface ReadingListLayoutProps {
	children: ReactNode;
}

const ReadingListLayout: FC<ReadingListLayoutProps> = async ({ children }) => {
	const session = await getServerSession(getAuthOptions());

	if (!session?.user?.id) {
		redirect("/login?callbackUrl=/reading-app");
	}

	return (
		<PageSurface
			shellClassName={styles.shell}
			surfaceClassName={styles.surface}
		>
			{/* Everything below is built from the client-side query cache. */}
			<ClientOnly fallback={<Loader />}>
				<FinishReminder />
				<NextSeriesBookPrompt />
				{children}
			</ClientOnly>
		</PageSurface>
	);
};

export default ReadingListLayout;
