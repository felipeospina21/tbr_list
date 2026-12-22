import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
	return {
		name: "My Reading List App",
		short_name: "ReadingList",
		description: "Track and manage your books and reading lists",
		start_url: "/reading-app",
		display: "standalone",
		background_color: "#13171c",
		theme_color: "#13171c",
		// Shown when long-pressing the installed app icon (Android, desktop).
		// Android shows up to four.
		shortcuts: [
			{
				name: "Currently reading",
				short_name: "Reading",
				url: "/reading-app?type=reading",
			},
			{
				name: "To be read",
				short_name: "TBR",
				url: "/reading-app?type=to_be_read",
			},
			{
				name: "Search books",
				short_name: "Search",
				url: "/reading-app/search",
			},
			{
				name: "Challenges",
				url: "/reading-app/challenges",
			},
			{
				name: "Stats",
				url: "/reading-app/stats",
			},
		],
		icons: [
			{
				src: "/tbr_icon_192x192.png",
				sizes: "192x192",
				type: "image/png",
			},
			{
				src: "/tbr_icon_512x512.png",
				sizes: "512x512",
				type: "image/png",
			},
		],
	};
}
