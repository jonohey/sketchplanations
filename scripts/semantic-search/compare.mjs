#!/usr/bin/env node
/**
 * Prototype: compare today's word search with semantic (embedding) search on
 * the queries in queries.json. Nothing here is used by the site.
 *
 * Usage: AI_GATEWAY_API_KEY=... node scripts/semantic-search/compare.mjs
 *
 * Optional: EMBEDDINGS_MODEL, and EMBEDDINGS_BASE_URL for any other
 * OpenAI-compatible embeddings API (including one running locally).
 * Uses data/search-index.json (written by setup.mjs), or the live site's copy.
 * Writes data/semantic-search-report.json and caches sketch embeddings in data/.
 */
import Fuse from "fuse.js";
import fs from "node:fs";

import {
	createSketchFuse,
	searchSketches,
} from "../../helpers/search/fuseSearch.js";
import {
	combineResults,
	embed,
	embeddingCacheKey,
	rankByMeaning,
	sketchToEmbeddingText,
} from "./semanticSearch.mjs";

const INDEX_FILE = "data/search-index.json";
const CACHE_FILE = "data/sketch-embeddings.json";
const REPORT_FILE = "data/semantic-search-report.json";
const TOP = 5;

const config = {
	baseUrl: process.env.EMBEDDINGS_BASE_URL ?? "https://ai-gateway.vercel.sh/v1",
	model: process.env.EMBEDDINGS_MODEL ?? "openai/text-embedding-3-small",
	apiKey: process.env.AI_GATEWAY_API_KEY,
};

const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));

const loadSketches = async () => {
	if (fs.existsSync(INDEX_FILE)) return readJson(INDEX_FILE).sketches;

	const response = await fetch("https://sketchplanations.com/api/search-index");
	if (!response.ok) throw new Error("Could not load the live search index");
	return (await response.json()).sketches;
};

const embedSketches = async (sketches) => {
	const cache = fs.existsSync(CACHE_FILE) ? readJson(CACHE_FILE) : {};
	const entries = sketches.map((sketch) => {
		const text = sketchToEmbeddingText(sketch);
		return { text, key: embeddingCacheKey(config.model, text) };
	});
	const missing = entries.filter(({ key }) => !cache[key]);
	const { embeddings, tokens } = await embed(
		missing.map(({ text }) => text),
		config,
	);

	missing.forEach(({ key }, index) => {
		cache[key] = embeddings[index];
	});
	fs.writeFileSync(CACHE_FILE, JSON.stringify(cache));
	console.log(
		`Embedded ${missing.length} of ${sketches.length} sketches (${tokens} tokens)`,
	);

	return entries.map(({ key }) => cache[key]);
};

const summarise = (rows, method) => {
	const ranks = rows.map((row) => row[method].rank);
	const within = (limit) =>
		ranks.filter((rank) => rank > 0 && rank <= limit).length;

	return `first: ${within(1)}/${rows.length}, top ${TOP}: ${within(TOP)}/${rows.length}`;
};

const sketches = await loadSketches();
const { described, known, unrelated } = readJson(
	new URL("./queries.json", import.meta.url),
);

const uids = new Set(sketches.map(({ uid }) => uid));
for (const uid of [...described, ...known].flatMap(({ expect }) => expect)) {
	if (!uids.has(uid)) throw new Error(`Unknown sketch in queries.json: ${uid}`);
}

const queries = [
	...described.map((entry) => ({ ...entry, group: "described" })),
	...known.map((entry) => ({ ...entry, group: "known" })),
	...unrelated.map((query) => ({ query, expect: [], group: "unrelated" })),
];

const sketchEmbeddings = await embedSketches(sketches);
const { embeddings: queryEmbeddings } = await embed(
	queries.map(({ query }) => query),
	config,
);
const fuse = createSketchFuse(Fuse, sketches);

const rows = queries.map(({ query, expect, group }, index) => {
	const { items: wordItems, matchQuality } = searchSketches(
		fuse,
		sketches,
		query,
	);
	const ranked = rankByMeaning(
		queryEmbeddings[index],
		sketches,
		sketchEmbeddings,
	);
	const meaningItems = ranked.slice(0, 20).map(({ item }) => item);
	const describe = (items) => ({
		rank: items.findIndex(({ uid }) => expect.includes(uid)) + 1,
		count: items.length,
		top: items.slice(0, TOP).map(({ title }) => title),
	});

	return {
		group,
		query,
		matchQuality,
		bestSimilarity: Number(ranked[0].similarity.toFixed(3)),
		current: describe(wordItems),
		semantic: describe(meaningItems),
		combined: describe(
			combineResults({ query, wordItems, matchQuality, meaningItems }),
		),
	};
});

fs.writeFileSync(
	REPORT_FILE,
	JSON.stringify({ model: config.model, rows }, null, "\t"),
);

for (const group of ["described", "known"]) {
	const groupRows = rows.filter((row) => row.group === group);
	console.log(`\n${group}`);
	for (const method of ["current", "semantic", "combined"]) {
		console.log(`  ${method.padEnd(9)} ${summarise(groupRows, method)}`);
	}
}

console.log(`\nFull results: ${REPORT_FILE}`);
