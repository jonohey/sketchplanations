import { describe, expect, it } from "vitest";

import {
	assetKey,
	collectAssetUrls,
	countByType,
	customTypeChanges,
	documentDropWarning,
	isAssetUrl,
	snapshotName,
} from "../../scripts/backup/lib.mjs";

describe("isAssetUrl", () => {
	it.each([
		"https://images.prismic.io/sketchplanations/abc_sketch.png?auto=format",
		"https://sketchplanations.cdn.prismic.io/sketchplanations/guide.pdf",
		"https://prismic-io.s3.amazonaws.com/sketchplanations/old.png",
	])("accepts %s", (url) => {
		expect(isAssetUrl(url)).toBe(true);
	});

	it.each([
		"https://sketchplanations.com/_next/image?url=https://images.prismic.io/x.png",
		"https://sketchplanations.cdn.prismic.io/api/v2",
		"http://images.prismic.io/sketchplanations/x.png",
		"not a url",
	])("rejects %s", (url) => {
		expect(isAssetUrl(url)).toBe(false);
	});
});

describe("collectAssetUrls", () => {
	it("finds every media file once, without resize parameters", () => {
		const documents = [
			{
				data: {
					image: {
						url: "https://images.prismic.io/sketchplanations/a.png?w=800",
						alt: "A",
					},
					body: [
						{
							spans: [
								{
									data: {
										link_type: "Web",
										url: "https://sketchplanations.com/about",
									},
								},
							],
						},
					],
				},
			},
			{
				data: {
					image: { url: "https://images.prismic.io/sketchplanations/a.png" },
					file: {
						url: "https://sketchplanations.cdn.prismic.io/sketchplanations/b.pdf",
					},
				},
			},
		];

		expect(collectAssetUrls(documents)).toEqual([
			"https://images.prismic.io/sketchplanations/a.png",
			"https://sketchplanations.cdn.prismic.io/sketchplanations/b.pdf",
		]);
	});
});

describe("assetKey", () => {
	it("keeps the host and path so every upload has its own key", () => {
		expect(
			assetKey("https://images.prismic.io/sketchplanations/abc_sketch.png"),
		).toBe("assets/images.prismic.io/sketchplanations/abc_sketch.png");
	});

	it("rejects a URL with no file path", () => {
		expect(() => assetKey("https://images.prismic.io/")).toThrow();
	});
});

describe("countByType", () => {
	it("counts documents per custom type", () => {
		expect(
			countByType([
				{ type: "sketchplanation" },
				{ type: "tag" },
				{ type: "sketchplanation" },
			]),
		).toEqual({ sketchplanation: 2, tag: 1 });
	});
});

describe("documentDropWarning", () => {
	it("stays quiet on the first backup, growth or a small drop", () => {
		expect(documentDropWarning(undefined, 1200)).toBeNull();
		expect(documentDropWarning(1200, 1210)).toBeNull();
		expect(documentDropWarning(1200, 1190)).toBeNull();
	});

	it("warns when many documents disappear", () => {
		expect(documentDropWarning(1200, 900)).toMatch(/1200 to 900/);
	});
});

describe("customTypeChanges", () => {
	const page = {
		id: "page",
		json: {
			Main: {
				uid: { type: "UID" },
				title: { type: "Text" },
			},
			Content: {
				body: {
					type: "Slices",
					config: { choices: { quote: { type: "Slice" } } },
				},
			},
		},
	};
	const apiTypes = { page: "Page" };
	const doc = (data) => ({ type: "page", data });

	it("finds nothing when the saved types match Prismic", () => {
		expect(
			customTypeChanges({
				customTypes: [page],
				apiTypes,
				documents: [doc({ title: "A", body: [{ slice_type: "quote" }] })],
			}),
		).toEqual([]);
	});

	it("notices a type added to or removed from Prismic", () => {
		expect(
			customTypeChanges({
				customTypes: [page],
				apiTypes: { post: "Post" },
				documents: [],
			}),
		).toEqual([
			'Type "post" is new in Prismic.',
			'Type "page" was removed from Prismic.',
		]);
	});

	it("notices fields and slices added or removed, once each", () => {
		expect(
			customTypeChanges({
				customTypes: [page],
				apiTypes,
				documents: [
					doc({ subtitle: "x", body: [{ slice_type: "video" }] }),
					doc({ subtitle: "y", body: [] }),
				],
			}),
		).toEqual([
			'Field "subtitle" is new on type "page".',
			'Slice "video" is new in "page.body".',
			'Field "title" was removed from type "page".',
		]);
	});

	it("can only check a type with no documents by name", () => {
		expect(
			customTypeChanges({ customTypes: [page], apiTypes, documents: [] }),
		).toEqual([]);
	});
});

describe("snapshotName", () => {
	it("is a sortable UTC timestamp that is safe in a path", () => {
		expect(snapshotName(new Date("2026-12-17T03:00:12.345Z"))).toBe(
			"2026-12-17T03-00-12Z",
		);
	});
});
