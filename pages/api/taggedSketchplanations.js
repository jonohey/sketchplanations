import * as prismic from "@prismicio/client";

import { shuffle } from "helpers";
import { client } from "services/prismic";

const parseTags = (tags) => {
	try {
		const parsed = JSON.parse(tags);
		return Array.isArray(parsed) && parsed.every((tag) => tag?.tag?.id)
			? parsed
			: null;
	} catch {
		return null;
	}
};

export default async function handler(req, res) {
	const { tags, excludeUid } = req.query;

	if (!tags) {
		return res.status(400).json({ error: "Missing tags" });
	}

	const parsedTags = typeof tags === "string" ? parseTags(tags) : null;

	if (!parsedTags) {
		return res.status(400).json({ error: "Invalid tags" });
	}

	const taggedSketchplanations = await Promise.all(
		parsedTags.map(async (tag) => {
			const taggedSketches = await client.getAllByType("sketchplanation", {
				filters: [
					prismic.filter.at("my.sketchplanation.tags.tag", tag.tag.id),
					excludeUid
						? prismic.filter.not("my.sketchplanation.uid", excludeUid)
						: null,
				].filter(Boolean),
			});

			if (taggedSketches.length === 0) return null;

			return {
				tag: tag.tag,
				sketchplanations: shuffle(taggedSketches),
			};
		}),
	);

	const filteredTaggedSketchplanations = taggedSketchplanations.filter(Boolean);

	res.status(200).json(shuffle(filteredTaggedSketchplanations));
}
