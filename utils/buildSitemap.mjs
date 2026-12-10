import { globby } from "globby";
import fs from "node:fs";
import { create } from "xmlbuilder2";

import {
	sortDocsByLastPublicationDateAsc,
	sortTagsByIdentifier,
} from "./fetchBuildCatalog.mjs";
import { sketchImageUrl } from "./sketchImage.mjs";

export function sitemapDocumentUrls({ sketchplanations, tags }) {
	const orderedSketches = sortDocsByLastPublicationDateAsc(sketchplanations);
	const lastSketchPubDate = new Date(
		orderedSketches[orderedSketches.length - 1].last_publication_date,
	);

	const urls = [];

	urls.push({
		loc: "https://sketchplanations.com/",
		changefreq: "weekly",
		lastmod: lastSketchPubDate.toISOString(),
		priority: "1.00",
	});

	for (const sketchplanation of orderedSketches) {
		const imageUrl = sketchImageUrl(sketchplanation.data?.image);

		urls.push({
			loc: `https://sketchplanations.com/${sketchplanation.uid}`,
			lastmod: new Date(sketchplanation.last_publication_date).toISOString(),
			priority: "0.80",
			...(imageUrl && { "image:image": { "image:loc": imageUrl } }),
		});
	}

	for (const tag of sortTagsByIdentifier(tags)) {
		urls.push({
			loc: `https://sketchplanations.com/categories/${tag.uid}`,
			lastmod: new Date(tag.last_publication_date).toISOString(),
			priority: "0.64",
		});
	}

	return urls;
}

async function buildSitemap(catalog) {
	console.time("[buildSitemap]");
	console.log("[buildSitemap] Starting...");

	const urls = sitemapDocumentUrls(catalog);

	const pages = await globby([
		"pages/**/*.js",
		"!pages/_*.js",
		"!pages/**/[uid].js",
		"!pages/**/[tag].js",
		"!pages/404.js",
		// Partner landing pages are noindex and shared only with partners.
		"!pages/explainer-kit/**",
		"!pages/500.js",
		"!pages/index.js",
		"!pages/preview.js",
		"!pages/thanks.js",
		"!pages/big-ideas-little-pictures-archive.js",
		"!pages/api/**/*.js",
	]);

	for (const page of pages) {
		const path = page.replace("pages", "").replace(".js", "");
		let priority = "0.64";

		if (path === "/about") {
			priority = "0.8";
		} else if (path === "/big-ideas-little-pictures") {
			priority = "0.8";
		} else if (path === "/explainer-kit") {
			priority = "0.8";
		} else if (path === "/categories") {
			priority = "0.8";
		} else if (path === "/search") {
			priority = "0.8";
		} else if (path === "/archive") {
			priority = "0.7";
		} else if (path === "/list") {
			priority = "0.7";
		} else if (path === "/licence") {
			priority = "0.3";
		} else if (path === "/wisdom") {
			priority = "0.1";
		} else if (path === "/privacy") {
			priority = "0.1";
		}

		urls.push({
			loc: `https://sketchplanations.com${path}`,
			priority: priority,
		});
	}

	// Public pages of the separate kit app, served at /kit by a proxy. Not in
	// pages/, so they are listed here. The members' library at /kit is noindex.
	for (const path of ["/kit/licence", "/kit/skill"]) {
		urls.push({
			loc: `https://sketchplanations.com${path}`,
			priority: "0.5",
		});
	}

	const obj = {
		urlset: {
			"@xmlns": "http://www.sitemaps.org/schemas/sitemap/0.9",
			"@xmlns:image": "http://www.google.com/schemas/sitemap-image/1.1",
			url: urls,
		},
	};

	const doc = create({ encoding: "UTF-8" }, obj);
	const xml = doc.end({ prettyPrint: true });
	fs.writeFileSync("public/sitemap.xml", xml);

	console.timeEnd("[buildSitemap]");
}

export default buildSitemap;
