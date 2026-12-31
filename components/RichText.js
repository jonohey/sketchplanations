import { LinkType } from "@prismicio/client";
import { PrismicRichText } from "@prismicio/react";
import sketchTooltipsData from "data/sketch-tooltips-data.json";
import { ExternalLink } from "lucide-react";

import {
	extractSketchplanationsUid,
	rewriteInternalUrl,
} from "helpers/rewriteInternalUrl";
import { linkResolver } from "services/prismic.mjs";

import FancyLink from "./FancyLink";
import SketchTooltip from "./SketchTooltip";

const RichText = ({ components: extraComponents, ...props }) => {
	return (
		<PrismicRichText
			{...props}
			components={{
				...extraComponents,
				hyperlink: ({ node, children }) => {
					let url = node.data.url;

					if (node.data.link_type === LinkType.Document) {
						url = linkResolver(node.data);
					}

					const link = {
						...node.data,
						url: rewriteInternalUrl(url),
					};

					// Sketchplanations links
					const uid = extractSketchplanationsUid(link.url);
					const image = sketchTooltipsData.find(
						({ uid: dataUid }) => dataUid === uid,
					);

					if (image) {
						return (
							<SketchTooltip uid={uid}>
								<FancyLink href={link.url}>{children}</FancyLink>
							</SketchTooltip>
						);
					}

					// Tag links
					// if (/\/tags(\/|$)/.test(link.url)) {
					// 	const correctedUrl = link.url.replace(
					// 		/\/tags(\/|$)/,
					// 		(_, slash) => `/categories${slash || ""}`,
					// 	);

					// 	link.url = correctedUrl;

					// 	if (correctedUrl)
					// 		return (
					// 			<>
					// 				<Debug>tag</Debug>
					// 				<FancyLink as={PrismicNextLink} field={correctedNode}>
					// 					{children}
					// 				</FancyLink>
					// 			</>
					// 		);
					// }

					// External links
					if (/^https?:\/\//.test(link.url)) {
						return (
							<FancyLink href={link.url} target="_blank" rel="noopener">
								<span className="inline">
									<span>{children}</span>{" "}
									<ExternalLink
										size={16}
										className="inline relate -translate-y-[2px]"
									/>
								</span>
							</FancyLink>
						);
					}

					return <FancyLink href={link.url}>{children}</FancyLink>;
				},
			}}
		/>
	);
};

export default RichText;
