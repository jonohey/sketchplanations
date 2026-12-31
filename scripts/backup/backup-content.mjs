// Back up all published Prismic content and the media files it uses.
//
// Writes into --out:
//   snapshots/<timestamp>/documents.json.gz   every published document
//   snapshots/<timestamp>/repository.json     types, tags, languages, refs
//   snapshots/<timestamp>/custom-types.json   content type definitions saved in prismic/customtypes
//   snapshots/<timestamp>/shared-slices.json  shared slice definitions saved in prismic/slices
//   snapshots/<timestamp>/manifest.json       counts and asset keys
//   assets/<host>/<path>                      original files not yet backed up
//
// Options:
//   --out <dir>          where to write (required)
//   --existing <file>    JSON array of keys already in the bucket; those files are skipped
//   --previous <file>    the last snapshot's manifest.json, to spot a sudden drop in documents
//
// Exit codes: 0 ok, 1 failed (upload nothing), 3 finished with warnings (upload, then alert).
// A warning includes content types that changed in Prismic since they were last
// saved with `pnpm backup:types`.
// Uses only Node built-ins, so it runs without installing dependencies.
import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { gzipSync } from "node:zlib";

import {
	CUSTOM_TYPES_DIR,
	SHARED_SLICES_DIR,
	assetKey,
	collectAssetUrls,
	countByType,
	customTypeChanges,
	documentDropWarning,
	snapshotName,
} from "./lib.mjs";

const API = "https://sketchplanations.cdn.prismic.io/api/v2";
const REPO_ROOT = fileURLToPath(new URL("../../", import.meta.url));
const PAGE_SIZE = 100;
const DOWNLOAD_CONCURRENCY = 6;

const { values: args } = parseArgs({
	options: {
		out: { type: "string" },
		existing: { type: "string" },
		previous: { type: "string" },
	},
});

if (!args.out) {
	console.error(
		"Usage: backup-content.mjs --out <dir> [--existing <file>] [--previous <file>]",
	);
	process.exit(1);
}

const readJsonIfPresent = async (path) =>
	path && existsSync(path) ? JSON.parse(await readFile(path, "utf8")) : null;

// Every saved definition in a prismic/ folder (none if the folder is missing).
const readModels = async (dir) => {
	const path = join(REPO_ROOT, dir);
	if (!existsSync(path)) return [];
	const files = (await readdir(path)).filter((f) => f.endsWith(".json")).sort();
	return Promise.all(
		files.map(async (f) => JSON.parse(await readFile(join(path, f), "utf8"))),
	);
};

const withRetries = async (label, fn, attempts = 3) => {
	for (let attempt = 1; ; attempt++) {
		try {
			return await fn();
		} catch (error) {
			if (attempt >= attempts || error.permanent) throw error;
			console.warn(`${label} failed (attempt ${attempt}): ${error.message}`);
			await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
		}
	}
};

const fetchOk = async (url) => {
	const response = await fetch(url);
	if (!response.ok) {
		const error = new Error(`HTTP ${response.status} for ${url}`);
		error.permanent = response.status === 404;
		throw error;
	}
	return response;
};

const fetchJson = (url) =>
	withRetries(url, async () => (await fetchOk(url)).json());

const writeOut = async (key, data) => {
	const path = join(args.out, key);
	await mkdir(dirname(path), { recursive: true });
	await writeFile(path, data);
};

const fetchAllDocuments = async (ref) => {
	const documents = [];
	for (let page = 1; ; page++) {
		const params = new URLSearchParams({
			ref,
			lang: "*",
			pageSize: String(PAGE_SIZE),
			page: String(page),
		});
		const body = await fetchJson(`${API}/documents/search?${params}`);
		documents.push(...body.results);
		if (page >= body.total_pages) {
			if (documents.length !== body.total_results_size) {
				throw new Error(
					`Expected ${body.total_results_size} documents, got ${documents.length}`,
				);
			}
			return documents.sort((a, b) => a.id.localeCompare(b.id));
		}
	}
};

const downloadAssets = async (urls, existingKeys) => {
	const queue = urls.filter((url) => !existingKeys.has(assetKey(url)));
	const failed = [];
	let downloaded = 0;

	const worker = async () => {
		for (let url = queue.shift(); url; url = queue.shift()) {
			try {
				const bytes = await withRetries(url, async () =>
					Buffer.from(await (await fetchOk(url)).arrayBuffer()),
				);
				if (bytes.length === 0) throw new Error(`Empty file: ${url}`);
				await writeOut(assetKey(url), bytes);
				downloaded++;
			} catch (error) {
				failed.push({ url, error: error.message });
			}
		}
	};

	await Promise.all(Array.from({ length: DOWNLOAD_CONCURRENCY }, worker));
	return { downloaded, failed };
};

const main = async () => {
	const warnings = [];
	const startedAt = new Date();
	const snapshot = `snapshots/${snapshotName(startedAt)}`;

	const customTypes = await readModels(CUSTOM_TYPES_DIR);
	const sharedSlices = await readModels(SHARED_SLICES_DIR);
	if (customTypes.length === 0) {
		throw new Error(
			`No content type definitions in ${CUSTOM_TYPES_DIR}/. Run pnpm backup:types.`,
		);
	}

	const repository = await fetchJson(API);
	const master = repository.refs.find((r) => r.isMasterRef);
	if (!master) throw new Error("No master ref in the Prismic API response");

	const documents = await fetchAllDocuments(master.ref);
	if (documents.length === 0) throw new Error("Prismic returned no documents");
	console.log(`Fetched ${documents.length} documents`);

	const assetUrls = collectAssetUrls(documents);
	const existingKeys = new Set((await readJsonIfPresent(args.existing)) ?? []);
	const { downloaded, failed } = await downloadAssets(assetUrls, existingKeys);
	console.log(
		`Assets: ${assetUrls.length} referenced, ${downloaded} new, ${failed.length} failed`,
	);
	for (const { url, error } of failed) {
		warnings.push(`Could not download ${url}: ${error}`);
	}

	const previous = await readJsonIfPresent(args.previous);
	const drop = documentDropWarning(previous?.documentCount, documents.length);
	if (drop) warnings.push(drop);

	const typeChanges = customTypeChanges({
		customTypes,
		apiTypes: repository.types ?? {},
		documents,
	});
	if (typeChanges.length > 0) {
		warnings.push(
			`Content types changed in Prismic since they were saved in ${CUSTOM_TYPES_DIR}/: ${typeChanges.join(" ")} Content is still backed up. To back up the new definitions, run pnpm backup:types and commit the result.`,
		);
	}

	const manifest = {
		createdAt: startedAt.toISOString(),
		ref: master.ref,
		documentCount: documents.length,
		countsByType: countByType(documents),
		customTypeCount: customTypes.length,
		sharedSliceCount: sharedSlices.length,
		assetCount: assetUrls.length,
		assets: assetUrls.map((url) => ({ url, key: assetKey(url) })),
		warnings,
	};

	await writeOut(
		`${snapshot}/documents.json.gz`,
		gzipSync(JSON.stringify(documents)),
	);
	const { refs, types, tags, languages } = repository;
	await writeOut(
		`${snapshot}/repository.json`,
		JSON.stringify({ refs, types, tags, languages }, null, "\t"),
	);
	await writeOut(
		`${snapshot}/custom-types.json`,
		JSON.stringify(customTypes, null, "\t"),
	);
	await writeOut(
		`${snapshot}/shared-slices.json`,
		JSON.stringify(sharedSlices, null, "\t"),
	);
	await writeOut(
		`${snapshot}/manifest.json`,
		JSON.stringify(manifest, null, "\t"),
	);
	console.log(`Wrote ${snapshot}`);

	if (warnings.length > 0) {
		// GitHub reads ::warning:: annotations from stdout.
		for (const warning of warnings) console.log(`::warning::${warning}`);
		process.exitCode = 3;
	}
};

main().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});
