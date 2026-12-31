import { createClient } from "@prismicio/client";
import { redirectToPreviewURL, setPreviewData } from "@prismicio/next/pages";

import { linkResolver } from "services/prismic";

export default async function handler(req, res) {
	// A client per request: enabling previews ties the client to this request.
	const client = createClient("sketchplanations");
	client.enableAutoPreviewsFromReq(req);

	setPreviewData({ req, res });

	await redirectToPreviewURL({ req, res, client, linkResolver });
}
