// Helpers for the backup scripts, kept free of I/O so they can be tested.

// Content type definitions saved from Prismic, relative to the repository root.
export const CUSTOM_TYPES_DIR = "prismic/customtypes";
export const SHARED_SLICES_DIR = "prismic/slices";

// Hosts that serve files uploaded to the Prismic media library.
const ASSET_HOST_PATTERNS = [
	/^images\.prismic\.io$/,
	/^[a-z0-9-]+\.cdn\.prismic\.io$/,
	/^prismic-io\.s3\.amazonaws\.com$/,
];

export const isAssetUrl = (value) => {
	let url;
	try {
		url = new URL(value);
	} catch {
		return false;
	}
	return (
		url.protocol === "https:" &&
		ASSET_HOST_PATTERNS.some((pattern) => pattern.test(url.hostname)) &&
		!url.pathname.startsWith("/api/")
	);
};

// The original file, without imgix resizing or format parameters.
export const originalAssetUrl = (value) => {
	const url = new URL(value);
	return `${url.origin}${url.pathname}`;
};

// Every media library file the documents point at, as original URLs.
export const collectAssetUrls = (documents) => {
	const urls = new Set();
	const walk = (node) => {
		if (Array.isArray(node)) {
			node.forEach(walk);
			return;
		}
		if (!node || typeof node !== "object") return;
		for (const [key, value] of Object.entries(node)) {
			if (key === "url" && typeof value === "string" && isAssetUrl(value)) {
				urls.add(originalAssetUrl(value));
			} else {
				walk(value);
			}
		}
	};
	walk(documents);
	return [...urls].sort();
};

// Prismic gives every upload a unique path, so the key never needs to change.
export const assetKey = (value) => {
	const url = new URL(value);
	const segments = url.pathname.split("/").filter(Boolean);
	if (segments.length === 0 || segments.some((s) => s === "." || s === "..")) {
		throw new Error(`Unexpected asset path: ${value}`);
	}
	return ["assets", url.hostname, ...segments].join("/");
};

export const countByType = (documents) => {
	const counts = {};
	for (const doc of documents) {
		counts[doc.type] = (counts[doc.type] ?? 0) + 1;
	}
	return Object.fromEntries(Object.entries(counts).sort());
};

// A sudden drop in documents suggests content was deleted, by mistake or not.
export const documentDropWarning = (
	previousCount,
	currentCount,
	maxDropRatio = 0.02,
) => {
	if (!previousCount) return null;
	const dropped = previousCount - currentCount;
	if (dropped <= 0 || dropped / previousCount <= maxDropRatio) return null;
	return `Document count fell from ${previousCount} to ${currentCount} since the last backup.`;
};

// A content type's top-level fields across all its tabs. The UID field is
// left out: the API returns it as the document's uid, not in data.
export const modelFields = (model) => {
	const fields = {};
	for (const tab of Object.values(model.json ?? {})) {
		for (const [id, field] of Object.entries(tab)) {
			if (field.type !== "UID") fields[id] = field;
		}
	}
	return fields;
};

// Differences between the content types saved in git and what Prismic serves.
// The Content API returns every field of a type on every document, even empty
// ones, so the documents show added and removed fields without a Types API token.
// Types with no published documents can only be checked by name.
export const customTypeChanges = ({ customTypes, apiTypes, documents }) => {
	const changes = new Set();
	const models = new Map(customTypes.map((model) => [model.id, model]));

	for (const id of Object.keys(apiTypes)) {
		if (!models.has(id)) changes.add(`Type "${id}" is new in Prismic.`);
	}
	for (const id of models.keys()) {
		if (!(id in apiTypes))
			changes.add(`Type "${id}" was removed from Prismic.`);
	}

	const seenFields = new Map();
	for (const doc of documents) {
		const model = models.get(doc.type);
		if (!model) continue;
		const fields = modelFields(model);
		const seen = seenFields.get(doc.type) ?? new Set();
		seenFields.set(doc.type, seen);

		for (const [id, value] of Object.entries(doc.data ?? {})) {
			seen.add(id);
			const field = fields[id];
			if (!field) {
				changes.add(`Field "${id}" is new on type "${doc.type}".`);
			} else if (field.type === "Slices" && Array.isArray(value)) {
				const choices = field.config?.choices ?? {};
				for (const slice of value) {
					if (!(slice.slice_type in choices)) {
						changes.add(
							`Slice "${slice.slice_type}" is new in "${doc.type}.${id}".`,
						);
					}
				}
			}
		}
	}
	for (const [type, seen] of seenFields) {
		for (const id of Object.keys(modelFields(models.get(type)))) {
			if (!seen.has(id)) {
				changes.add(`Field "${id}" was removed from type "${type}".`);
			}
		}
	}
	return [...changes];
};

// Folder-safe UTC timestamp, e.g. 2026-12-17T03-00-12Z.
export const snapshotName = (date) =>
	date
		.toISOString()
		.replace(/\.\d{3}Z$/, "Z")
		.replaceAll(":", "-");
