import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import redirects from "../../redirects.mjs";

const read = (path) =>
	readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");

const redirectedSources = new Set(redirects.map(({ source }) => source));

const linkedCategories = (source) => [
	...[...source.matchAll(/href="\/categories\/([a-z0-9-]+)"/g)].map(
		([, slug]) => slug,
	),
	...[...source.matchAll(/uid: "([a-z0-9-]+)"/g)].map(([, slug]) => slug),
];

describe("hard-coded category links", () => {
	// A redirected category breaks client-side navigation: the data route
	// redirects and the tag page renders without props (SKETCHPLANATIONS-X0).
	it.each(["components/Footer.js", "pages/about.js"])(
		"%s links only to categories that are not redirected",
		(path) => {
			const slugs = linkedCategories(read(path));

			expect(slugs.length).toBeGreaterThan(0);
			for (const slug of slugs) {
				expect(redirectedSources).not.toContain(`/categories/${slug}`);
			}
		},
	);
});
