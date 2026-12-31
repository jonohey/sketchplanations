import { compile, match } from "path-to-regexp";

import redirects from "../redirects.mjs";

const MAX_REDIRECT_HOPS = 5;
const SKETCHPLANATIONS_ORIGIN_RE =
	/^https?:\/\/(www\.)?sketchplanations\.com(?=\/|\?|#|$)/i;
const DYNAMIC_SOURCE_RE = /[:*+?(){}\\]/;

const safeDecode = (value) => {
	try {
		return decodeURIComponent(value);
	} catch {
		return value;
	}
};

const splitUrl = (url) => {
	const hashIndex = url.indexOf("#");
	const withoutHash = hashIndex === -1 ? url : url.slice(0, hashIndex);
	const hash = hashIndex === -1 ? "" : url.slice(hashIndex);

	const queryIndex = withoutHash.indexOf("?");
	const pathname =
		queryIndex === -1 ? withoutHash : withoutHash.slice(0, queryIndex);
	const search = queryIndex === -1 ? "" : withoutHash.slice(queryIndex);

	return { pathname, search, hash };
};

const normalizePathname = (pathname) =>
	pathname.length > 1 ? pathname.replace(/\/+$/, "") || "/" : pathname;

export const maybeRelativeUrl = (url) => {
	if (typeof url !== "string" || !SKETCHPLANATIONS_ORIGIN_RE.test(url)) {
		return url;
	}

	const rest = url.replace(SKETCHPLANATIONS_ORIGIN_RE, "");
	return rest.startsWith("/") ? rest : `/${rest}`;
};

const mergeDestination = (destination, search, hash) => {
	const dest = splitUrl(maybeRelativeUrl(destination));
	let mergedSearch = dest.search;
	if (search) {
		mergedSearch = mergedSearch ? `${mergedSearch}&${search.slice(1)}` : search;
	}
	return `${dest.pathname}${mergedSearch}${hash || dest.hash}`;
};

export const createRedirectRewriter = (redirectRules = redirects) => {
	const exactRedirects = new Map();
	const patternRedirects = [];

	for (const redirect of redirectRules) {
		if (!DYNAMIC_SOURCE_RE.test(redirect.source)) {
			exactRedirects.set(redirect.source, redirect.destination);
			exactRedirects.set(safeDecode(redirect.source), redirect.destination);
			continue;
		}

		try {
			const matchFn = match(redirect.source, { decode: decodeURIComponent });
			const escapedDestination = redirect.destination.replace(
				/^(https?):\/\//,
				"$1\\://",
			);
			const toPath = compile(escapedDestination);
			patternRedirects.push({ matchFn, toPath });
		} catch (error) {
			console.error(
				`Error processing redirect ${redirect.source} -> ${redirect.destination}:`,
				error,
			);
		}
	}

	const matchSingleHop = (pathname) => {
		const exact =
			exactRedirects.get(pathname) ?? exactRedirects.get(safeDecode(pathname));
		if (exact) return exact;

		for (const { matchFn, toPath } of patternRedirects) {
			try {
				const result = matchFn(pathname);
				if (result) {
					return toPath(result.params);
				}
			} catch {
				// Ignore malformed percent-encoding in untrusted URLs
			}
		}

		return null;
	};

	return (url) => {
		if (
			typeof url !== "string" ||
			!url.startsWith("/") ||
			/^https?:\/\//i.test(url)
		) {
			return url;
		}

		let current = url;
		let didRedirect = false;
		const seen = new Set();

		for (let hop = 0; hop < MAX_REDIRECT_HOPS; hop += 1) {
			if (/^https?:\/\//i.test(current) || !current.startsWith("/")) {
				break;
			}

			const { pathname, search, hash } = splitUrl(current);
			const lookupPath = normalizePathname(pathname);
			if (seen.has(lookupPath)) break;
			seen.add(lookupPath);

			const destination = matchSingleHop(lookupPath);
			if (!destination) break;

			current = mergeDestination(destination, search, hash);
			didRedirect = true;
		}

		return didRedirect ? current : url;
	};
};

export const rewriteWithRedirects = createRedirectRewriter();

export const rewriteInternalUrl = (url) =>
	rewriteWithRedirects(maybeRelativeUrl(url));

// Matches single-segment root sketch paths (e.g. "/chestertons-fence"),
// ignoring multi-segment routes ("/categories/eponym") and external URLs.
export const extractSketchplanationsUid = (url) => {
	if (typeof url !== "string") return null;
	const match = url.match(/^\/([^/?#]+)(?:[?#].*)?$/);
	return match ? match[1] : null;
};
