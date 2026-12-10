import { withSentryConfig } from "@sentry/nextjs/config";

import redirects from "./redirects.mjs";

const nextConfig = {
	allowedDevOrigins: ["*.trycloudflare.com"],
	experimental: {
		scrollRestoration: true, // return to the previous scroll position on Back/Forward
		largePageDataBytes: 256 * 1000, // 128KB by default
	},
	images: {
		remotePatterns: [
			{
				hostname: "images.prismic.io",
			},
		],
		imageSizes: [16, 32, 48, 64, 96, 128, 256, 384, 448, 512],
		qualities: [75, 85, 90, 95],
		// loader: "custom",
		// loaderFile: "./loader.js",
	},
	async headers() {
		return [
			{
				source: "/rss.xml",
				headers: [
					{
						key: "Content-Type",
						value: "application/rss+xml",
					},
					{
						key: "Cache-Control",
						value: "public, max-age=3600",
					},
				],
			},
			{
				// Partner landing pages repeat /explainer-kit; keep them out of
				// search results (the page also sets a robots meta tag).
				source: "/explainer-kit/:partner",
				headers: [
					{
						key: "X-Robots-Tag",
						value: "noindex, nofollow",
					},
				],
			},
			{
				// Ad landing alias of the book page; keep it out of search results.
				source: "/big-ideas-gift",
				headers: [
					{
						key: "X-Robots-Tag",
						value: "noindex",
					},
				],
			},
		];
	},
	async rewrites() {
		return [
			// Separate path so Vercel Web Analytics can filter ad traffic by page.
			{
				source: "/big-ideas-gift",
				destination: "/big-ideas-little-pictures",
			},
		];
	},
	async redirects() {
		return redirects;
	},
};

export default withSentryConfig(nextConfig, {
	org: process.env.SENTRY_ORG,
	project: process.env.SENTRY_PROJECT,
	authToken: process.env.SENTRY_AUTH_TOKEN,
	// Only print source-map upload logs in CI
	silent: !process.env.CI,
	widenClientFileUpload: true,
	webpack: {
		treeshake: {
			removeDebugLogging: true,
		},
	},
});
