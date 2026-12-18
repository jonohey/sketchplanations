import { describe, expect, it } from "vitest";

import {
	createRedirectRewriter,
	extractSketchplanationsUid,
	maybeRelativeUrl,
	rewriteInternalUrl,
} from "helpers/rewriteInternalUrl";

describe("rewriteInternalUrl", () => {
	it.each([
		[
			"https://sketchplanations.com/tags/cognitive-bias",
			"/categories/psychology",
		],
		[
			"https://sketchplanations.com/tags/behavioral-psychology",
			"/categories/psychology",
		],
		[
			"https://sketchplanations.com/tags/information-design",
			"/categories/design",
		],
		["https://sketchplanations.com/tags/clouds", "/categories/weather"],
		[
			"https://sketchplanations.com/tags/lateral-thinking",
			"/categories/thinking-tool",
		],
		["/categories/brand", "/categories/marketing"],
		[
			"https://sketchplanations.com/categories/cognitive-bias/",
			"/categories/psychology",
		],
	])(
		"follows multi-hop and trailing-slash redirects: %s -> %s",
		(input, expected) => {
			expect(rewriteInternalUrl(input)).toBe(expected);
		},
	);

	it("preserves query strings and hashes across internal redirects", () => {
		expect(
			rewriteInternalUrl("https://sketchplanations.com/explore?q=tufte#top"),
		).toBe("/search?q=tufte#top");
	});

	it("handles external redirect targets that include query parameters", () => {
		expect(rewriteInternalUrl("https://sketchplanations.com/shop")).toBe(
			"https://www.redbubble.com/people/sketchplanator/shop?asc=u",
		);
		expect(rewriteInternalUrl("https://sketchplanations.com/license")).toBe(
			"/licence",
		);
	});

	it("leaves non-redirected internal paths and external domains untouched", () => {
		expect(rewriteInternalUrl("https://sketchplanations.com/murphys-law")).toBe(
			"/murphys-law",
		);
		expect(
			maybeRelativeUrl("https://sketchplanations.com.example.com/murphys-law"),
		).toBe("https://sketchplanations.com.example.com/murphys-law");
		expect(rewriteInternalUrl("https://en.wikipedia.org/wiki/Apophenia")).toBe(
			"https://en.wikipedia.org/wiki/Apophenia",
		);
	});

	it("terminates safely if redirect rules contain a cycle", () => {
		const rewrite = createRedirectRewriter([
			{ source: "/a", destination: "/b" },
			{ source: "/b", destination: "/a" },
		]);
		expect(() => rewrite("/a")).not.toThrow();
	});
});

describe("extractSketchplanationsUid", () => {
	it("matches root sketch paths and ignores category or external URLs", () => {
		expect(extractSketchplanationsUid("/chestertons-fence")).toBe(
			"chestertons-fence",
		);
		expect(
			extractSketchplanationsUid("/sonic-boom?utm_source=newsletter"),
		).toBe("sonic-boom");
		expect(extractSketchplanationsUid("/categories/eponym")).toBeNull();
		expect(
			extractSketchplanationsUid("https://en.wikipedia.org/wiki/Siphon"),
		).toBeNull();
	});
});
