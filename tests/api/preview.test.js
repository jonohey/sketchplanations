import { Client } from "@prismicio/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import exitHandler from "../../pages/api/exit-preview";
import previewHandler from "../../pages/api/preview";

const createResponse = () => ({
	appendHeader: vi.fn(),
	clearPreviewData: vi.fn(),
	json: vi.fn(),
	redirect: vi.fn(),
	setHeader: vi.fn(),
	setPreviewData: vi.fn(),
});

describe("/api/preview", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("redirects home when there is no preview token", async () => {
		const res = createResponse();
		await previewHandler({ query: {}, cookies: {} }, res);
		expect(res.redirect).toHaveBeenCalledWith("/");
		expect(res.setPreviewData).not.toHaveBeenCalled();
	});

	it("starts a preview and redirects to the previewed document", async () => {
		const getByID = vi.spyOn(Client.prototype, "getByID").mockResolvedValue({
			id: "doc1",
			type: "sketchplanation",
			uid: "my-sketch",
			lang: "en-gb",
			tags: [],
		});
		const res = createResponse();
		await previewHandler(
			{ query: { token: "preview-ref", documentId: "doc1" }, cookies: {} },
			res,
		);
		expect(getByID).toHaveBeenCalledWith(
			"doc1",
			expect.objectContaining({ ref: "preview-ref" }),
		);
		expect(res.setPreviewData).toHaveBeenCalledWith({ ref: "preview-ref" });
		expect(res.redirect).toHaveBeenCalledWith("/my-sketch");
	});
});

describe("/api/exit-preview", () => {
	it("clears the preview session", () => {
		const res = createResponse();
		exitHandler({ query: {}, cookies: {} }, res);
		expect(res.clearPreviewData).toHaveBeenCalled();
		expect(res.json).toHaveBeenCalledWith({ success: true });
	});
});
