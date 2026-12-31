import { beforeEach, describe, expect, it, vi } from "vitest";

import handler from "../../pages/api/taggedSketchplanations";

const { prismicClientMock } = vi.hoisted(() => ({
	prismicClientMock: { getAllByType: vi.fn() },
}));

vi.mock("services/prismic", () => ({ client: prismicClientMock }));

const createResponse = () => ({
	statusCode: undefined,
	body: undefined,
	status(code) {
		this.statusCode = code;
		return this;
	},
	json(body) {
		this.body = body;
		return this;
	},
});

describe("/api/taggedSketchplanations", () => {
	beforeEach(() => {
		prismicClientMock.getAllByType.mockReset();
	});

	it("returns 400 when tags is missing", async () => {
		const res = createResponse();
		await handler({ query: {} }, res);
		expect(res.statusCode).toBe(400);
		expect(prismicClientMock.getAllByType).not.toHaveBeenCalled();
	});

	it.each([
		["not JSON", "notjson"],
		["not an array", '{"tag":{"id":"x"}}'],
		["missing tag ids", '[{"tag":{}}]'],
		["repeated query param", ["[]", "[]"]],
	])("returns 400 when tags is %s", async (_, tags) => {
		const res = createResponse();
		await handler({ query: { tags } }, res);
		expect(res.statusCode).toBe(400);
		expect(prismicClientMock.getAllByType).not.toHaveBeenCalled();
	});

	it("returns tagged sketchplanations for valid tags", async () => {
		prismicClientMock.getAllByType.mockResolvedValue([{ uid: "a" }]);
		const tag = { id: "t1", uid: "tag-one" };
		const res = createResponse();
		await handler(
			{ query: { tags: JSON.stringify([{ tag }]), excludeUid: "b" } },
			res,
		);
		expect(res.statusCode).toBe(200);
		expect(res.body).toEqual([{ tag, sketchplanations: [{ uid: "a" }] }]);
	});
});
