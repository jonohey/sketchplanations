// Save Prismic's content type definitions into prismic/ so the nightly backup
// (and a restore) has them. Run this after changing a type in Prismic:
//
//   pnpm backup:types
//
// Needs PRISMIC_WRITE_TOKEN in .env.local: Prismic's Custom Types API only
// accepts write tokens. Only reads are made. The token stays on this machine;
// the nightly backup itself needs no Prismic token.
import dotenv from "dotenv";
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { CUSTOM_TYPES_DIR, SHARED_SLICES_DIR } from "./lib.mjs";

const REPO_ROOT = fileURLToPath(new URL("../../", import.meta.url));
dotenv.config({ path: join(REPO_ROOT, ".env"), quiet: true });
dotenv.config({
	path: join(REPO_ROOT, ".env.local"),
	override: true,
	quiet: true,
});

const token = process.env.PRISMIC_WRITE_TOKEN?.trim();
if (!token) {
	console.error(
		"PRISMIC_WRITE_TOKEN is not set. Add a write token to .env.local (Prismic → Settings → API & Security → Write APIs), run this, then remove it again if you like.",
	);
	process.exit(1);
}

const fetchAll = async (path) => {
	const response = await fetch(`https://customtypes.prismic.io${path}`, {
		headers: {
			repository: "sketchplanations",
			Authorization: `Bearer ${token}`,
		},
	});
	if (!response.ok) {
		throw new Error(
			`HTTP ${response.status} from the Custom Types API ${path}`,
		);
	}
	return response.json();
};

// Write one file per model and remove files for models that no longer exist.
const writeModels = async (dir, models) => {
	const target = join(REPO_ROOT, dir);
	await mkdir(target, { recursive: true });
	const keep = new Set(models.map((model) => `${model.id}.json`));
	for (const file of await readdir(target)) {
		if (file.endsWith(".json") && !keep.has(file)) {
			await rm(join(target, file));
			console.log(`Removed ${dir}/${file}`);
		}
	}
	for (const model of models) {
		await writeFile(
			join(target, `${model.id}.json`),
			`${JSON.stringify(model, null, "\t")}\n`,
		);
	}
	console.log(`Saved ${models.length} definitions in ${dir}/`);
};

const customTypes = await fetchAll("/customtypes");
if (!Array.isArray(customTypes) || customTypes.length === 0) {
	throw new Error("The Custom Types API returned no content types");
}
await writeModels(CUSTOM_TYPES_DIR, customTypes);
await writeModels(SHARED_SLICES_DIR, await fetchAll("/slices"));
console.log("Review the changes with git diff, then commit them.");
