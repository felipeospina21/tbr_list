"use client";
import { usePathname } from "next/navigation";
import { type FC, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { NavDock } from "./NavDock";
import styles from "./PageSurface.module.css";
import { SectionBackdrop } from "./SectionBackdrop";

interface PageSurfaceProps {
	children: ReactNode;
	after?: ReactNode;
	className?: string;
	shellClassName?: string;
	surfaceClassName?: string;
	withBackdrop?: boolean;
}

export type NavItems = "library" | "search" | "challenges" | "stats"; // | "mood"

export const PageSurface: FC<PageSurfaceProps> = ({
	children,
	after,
	className,
	shellClassName,
	surfaceClassName,
	withBackdrop = true,
}) => {
	const path = usePathname();
	const activeNav = getActiveNav(path);
	// The year in review is a full-screen story, so the dock stays out of it.
	const showNav = !path.includes("/year-in-review");

	return (
		<main className={cn(styles.main, className)}>
			<section className={cn(styles.surface, surfaceClassName)}>
				{withBackdrop ? <SectionBackdrop /> : null}

				<div className={cn(styles.shell, shellClassName)}>{children}</div>
			</section>

			{after}
			{showNav && <NavDock activeNav={activeNav} />}
		</main>
	);
};

function getActiveNav(path: string): NavItems {
	const activeNav = path.split("/").pop();
	const tabs = ["search", "challenges", "stats"];

	if (!activeNav || (activeNav && !tabs.includes(activeNav))) {
		return "library";
	}

	return activeNav as NavItems;
}
