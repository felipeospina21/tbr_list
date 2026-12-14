import type { NextConfig } from "next";
import { withSerwist } from "@serwist/turbopack";

const nextConfig: NextConfig = {
	// A stray lockfile in the home directory made Turbopack treat ~ as the
	// workspace root, which breaks next/font in dev. Pin it to this project.
	turbopack: {
		root: __dirname,
	},
	images: {
		remotePatterns: [
			{
				protocol: "https",
				hostname: "books.google.com",
			},
			{
				protocol: "https",
				hostname: "books.googleusercontent.com",
			},
			{
				protocol: "https",
				hostname: "covers.openlibrary.org",
			},
			{
				protocol: "https",
				hostname: "assets.hardcover.app",
			},
		],
	},
};

export default withSerwist(nextConfig);
