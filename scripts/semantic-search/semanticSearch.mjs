import { createHash } from "node:crypto";

const BATCH_SIZE = 50;
const CONCURRENCY = 4;
// Queries of this many words or more usually describe an idea rather than name
// a sketch, so word matches alone shouldn't lead.
const DESCRIPTIVE_QUERY_WORDS = 4;

export const sketchToEmbeddingText = ({ title, categories, imageAlt, body }) =>
	[title, categories, imageAlt, body].filter(Boolean).join("\n");

export const embeddingCacheKey = (model, text) =>
	createHash("sha256").update(`${model}\n${text}`).digest("hex");

const embedBatch = async (texts, { baseUrl, apiKey, model }) => {
	const response = await fetch(`${baseUrl}/embeddings`, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
		},
		body: JSON.stringify({ model, input: texts }),
	});

	if (!response.ok) {
		throw new Error(
			`Embeddings request failed: ${response.status} ${await response.text()}`,
		);
	}

	const { data, usage } = await response.json();
	const embeddings = new Array(texts.length);
	for (const { index, embedding } of data) embeddings[index] = embedding;

	return { embeddings, tokens: usage?.total_tokens ?? 0 };
};

export const embed = async (texts, config) => {
	const batches = [];
	for (let start = 0; start < texts.length; start += BATCH_SIZE) {
		batches.push(texts.slice(start, start + BATCH_SIZE));
	}

	const results = [];
	for (let start = 0; start < batches.length; start += CONCURRENCY) {
		results.push(
			...(await Promise.all(
				batches
					.slice(start, start + CONCURRENCY)
					.map((batch) => embedBatch(batch, config)),
			)),
		);
	}

	return {
		embeddings: results.flatMap(({ embeddings }) => embeddings),
		tokens: results.reduce((sum, { tokens }) => sum + tokens, 0),
	};
};

export const cosineSimilarity = (a, b) => {
	let dot = 0;
	let normA = 0;
	let normB = 0;

	for (let i = 0; i < a.length; i++) {
		dot += a[i] * b[i];
		normA += a[i] ** 2;
		normB += b[i] ** 2;
	}

	return dot / Math.sqrt(normA * normB);
};

export const rankByMeaning = (queryEmbedding, sketches, sketchEmbeddings) =>
	sketches
		.map((item, index) => ({
			item,
			similarity: cosineSimilarity(queryEmbedding, sketchEmbeddings[index]),
		}))
		.sort((a, b) => b.similarity - a.similarity);

// Reciprocal rank fusion: an item scores by its position in each list, so one
// that is near the top of either list, or in both, comes out near the top.
const RANK_OFFSET = 60;

const mergeByRank = (...lists) => {
	const scores = new Map();

	for (const list of lists) {
		list.forEach((item, index) => {
			const entry = scores.get(item.id) ?? { item, score: 0 };
			entry.score += 1 / (RANK_OFFSET + index + 1);
			scores.set(item.id, entry);
		});
	}

	return [...scores.values()]
		.sort((a, b) => b.score - a.score)
		.map(({ item }) => item);
};

const joinWithoutRepeats = (...lists) => [
	...new Map(lists.flat().map((item) => [item.id, item])).values(),
];

// Short query with good word matches (someone naming a sketch): words lead.
// Descriptive query with good word matches: merge both. Otherwise meaning leads.
export const combineResults = ({
	query,
	wordItems,
	matchQuality,
	meaningItems,
}) => {
	if (matchQuality !== "good") {
		return joinWithoutRepeats(meaningItems, wordItems);
	}

	const isDescriptive =
		query.trim().split(/\s+/).length >= DESCRIPTIVE_QUERY_WORDS;

	return isDescriptive
		? mergeByRank(meaningItems, wordItems)
		: joinWithoutRepeats(wordItems, meaningItems);
};
