import { afterEach, describe, expect, it, vi } from "vitest";

import {
	combineResults,
	cosineSimilarity,
	embed,
	rankByMeaning,
} from "../../scripts/semantic-search/semanticSearch.mjs";

const a = { id: "a" };
const b = { id: "b" };
const c = { id: "c" };

afterEach(() => vi.unstubAllGlobals());

describe("cosineSimilarity", () => {
	it("ignores vector length", () => {
		expect(cosineSimilarity([1, 0], [5, 0])).toBeCloseTo(1);
		expect(cosineSimilarity([1, 0], [0, 3])).toBeCloseTo(0);
	});
});

describe("rankByMeaning", () => {
	it("puts the closest sketch first", () => {
		const ranked = rankByMeaning(
			[1, 0],
			[a, b],
			[
				[0, 1],
				[1, 0.1],
			],
		);
		expect(ranked.map(({ item }) => item.id)).toEqual(["b", "a"]);
	});
});

describe("combineResults", () => {
	const ids = (query, matchQuality) =>
		combineResults({
			query,
			matchQuality,
			wordItems: [a, b],
			meaningItems: [c, b],
		}).map(({ id }) => id);

	it("leads with good word matches for short queries", () => {
		expect(ids("iceberg", "good")).toEqual(["a", "b", "c"]);
	});

	it("leads with meaning when word matches are weak", () => {
		expect(ids("iceberg", "weak")).toEqual(["c", "b", "a"]);
	});

	it("merges both lists for descriptive queries", () => {
		expect(ids("smell after it rains", "good")).toEqual(["b", "c", "a"]);
	});
});

describe("embed", () => {
	it("batches requests and keeps the input order", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(async (_url, { body }) => {
				const data = JSON.parse(body).input.map((text, index) => ({
					index,
					embedding: [Number(text)],
				}));
				return Response.json({
					data: data.reverse(),
					usage: { total_tokens: data.length },
				});
			}),
		);

		const texts = Array.from({ length: 120 }, (_, index) => String(index));
		const { embeddings, tokens } = await embed(texts, {
			baseUrl: "http://test",
			model: "test",
		});

		expect(fetch).toHaveBeenCalledTimes(3);
		expect(embeddings.map(([value]) => String(value))).toEqual(texts);
		expect(tokens).toBe(120);
	});
});
