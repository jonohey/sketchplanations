import * as prismic from "@prismicio/client";
import { ChevronRight, Lightbulb } from "lucide-react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect } from "react";

import styles from "./[tag].module.css";

import FancyLink from "components/FancyLink";
import JsonLd from "components/JsonLd";
import SketchplanationsGrid from "components/SketchplanationsGrid";
import TextHeader from "components/TextHeader";
import { humanizeTag, pageTitle } from "helpers";
import { categoryNavContext } from "helpers/navContext";
import { buildCategoryStructuredData } from "helpers/structuredData";
import useRestoreNavReturnTarget from "hooks/useRestoreNavReturnTarget";
import { client } from "services/prismic";

const MISSING_PROPS_REDIRECT_KEY = "sp:category-redirect-recovery";

const Tag = ({ tag, tagSlug, sketchplanations }) => {
	const router = useRouter();
	const resolvedSlug = tagSlug || router.query.tag;
	useRestoreNavReturnTarget([resolvedSlug]);

	// Client-side navigation to a redirected category fetches /_next/data/…/<slug>.json,
	// which 308s to the HTML destination and mounts Tag with empty props.
	const isMissingData = !router.isFallback && !Array.isArray(sketchplanations);

	useEffect(() => {
		if (!isMissingData || !router.asPath?.startsWith("/categories/")) return;

		try {
			const previous = sessionStorage.getItem(MISSING_PROPS_REDIRECT_KEY);
			if (previous === router.asPath) {
				sessionStorage.removeItem(MISSING_PROPS_REDIRECT_KEY);
				return;
			}
			sessionStorage.setItem(MISSING_PROPS_REDIRECT_KEY, router.asPath);
		} catch {
			// Ignore storage errors in restricted browsing modes
		}

		window.location.replace(router.asPath);
	}, [isMissingData, router.asPath]);

	if (router.isFallback || isMissingData) {
		return <div>Loading…</div>;
	}

	const description = `Practical ideas, frameworks and techniques related to ${tag}, explained simply with visual examples. Browse the collection and find concepts to learn, use and share.`;
	const navContext = categoryNavContext(
		{ slug: resolvedSlug, label: tag },
		sketchplanations.map(({ uid }) => uid),
	);

	return (
		<>
			<Head>
				<title>{pageTitle(`${tag}: ideas, frameworks and examples`)}</title>
				<meta name="description" content={description} />
				<link
					rel="canonical"
					href={`https://sketchplanations.com/categories/${router.query.tag}`}
				/>
			</Head>
			<JsonLd
				data={buildCategoryStructuredData({
					slug: router.query.tag,
					name: tag,
					description,
					sketches: sketchplanations,
				})}
			/>
			<div className={styles.root} key={tag}>
				<nav className="text-sm mb-4 px-6">
					<div className="flex items-center">
						<Link href="/" className="text-blue-600 hover:underline">
							Home
						</Link>
						<ChevronRight className="mx-1" size={16} />
						<Link href="/categories" className="text-blue-600 hover:underline">
							Categories
						</Link>
						<ChevronRight className="mx-1" size={16} />
						<span className="text-gray-600 dark:text-gray-300">{tag}</span>
					</div>
				</nav>
				<div className="pt-2 px-6 text-center">
					<TextHeader className={styles.header}>
						{tag}: ideas and frameworks explained
					</TextHeader>
					<p className="prose mx-auto mt-2 sm:mt-3 mb-8 max-w-2xl text-textSubdued">
						A collection of ideas, frameworks and techniques related to {tag},
						explained clearly so they are easy to understand and share.
						<span className="hidden md:inline">
							{" "}
							Browse practical concepts, principles and tips, with visual
							examples to make them memorable.
						</span>
					</p>
				</div>
				<SketchplanationsGrid
					prismicDocs={sketchplanations}
					navContext={navContext}
				/>
				<div className="text-center mt-8 mb-8">
					<p>
						<FancyLink
							href="https://forms.gle/c6LymLW5vLx9FUeW6"
							target="_blank"
							rel="noopener noreferrer"
						>
							<span className="inline-flex items-center gap-2">
								<Lightbulb size={16} />
								Suggest an idea
							</span>
						</FancyLink>
					</p>
				</div>
			</div>
		</>
	);
};

export async function getStaticPaths() {
	const tags = await client.getAllByType("tag");
	const tagPaths = tags.map((tag) => ({ params: { tag: tag.slugs[0] } }));

	return {
		paths: tagPaths,
		fallback: true,
	};
}

export async function getStaticProps({ params: { tag } }) {
	const tagIdentifer = tag.replace(/-/g, " ");
	let tagDocs = await client.get({
		filters: [prismic.filter.at("my.tag.identifier", tagIdentifer)],
		pageSize: 1,
	});

	// The tag probably has a - in it
	if (tagDocs.total_results_size === 0) {
		tagDocs = await client.get({
			filters: [prismic.filter.at("my.tag.identifier", tag)],
			pageSize: 1,
		});
	}

	const tagDoc = tagDocs?.results[0];

	if (!tagDoc) return { notFound: true };

	const sketchplanations = await client.dangerouslyGetAll({
		filters: [
			prismic.filter.at("document.type", "sketchplanation"),
			prismic.filter.at("my.sketchplanation.tags.tag", tagDoc.id),
		],
		orderings: [
			{
				field: "my.sketchplanation.published_at",
				direction: "desc",
			},
		],
		fetch: ["sketchplanation.title", "sketchplanation.image"],
	});

	return {
		props: {
			tag: humanizeTag(tagDoc.uid),
			tagSlug: tagDoc.uid || tagDoc.slugs?.[0] || tag,
			sketchplanations: sketchplanations.map(({ id, uid, data }) => ({
				id,
				uid,
				data: {
					title: data.title,
					image: data.image,
				},
			})),
		},
	};
}

export default Tag;
