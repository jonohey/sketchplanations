import { describe, expect, it } from "vitest";

import {
	EXPLAINER_KIT_PARTNERS,
	discountedAmount,
	formatPrice,
	partnerCheckoutUrl,
} from "helpers/explainerKitPartners";

describe("EXPLAINER_KIT_PARTNERS", () => {
	it.each(Object.entries(EXPLAINER_KIT_PARTNERS))(
		"%s has everything its page needs",
		(slug, partner) => {
			expect(slug).toMatch(/^[a-z0-9-]+$/);
			expect(partner).toMatchObject({
				name: expect.any(String),
				audience: expect.any(String),
				logo: {
					src: expect.stringMatching(/^\/images\/partners\//),
					width: expect.any(Number),
					height: expect.any(Number),
				},
				logoAlt: expect.any(String),
				promoCode: expect.any(String),
				codeSource: expect.any(String),
			});
			if (partner.illustration) {
				expect(partner.illustration).toMatchObject({
					src: expect.stringMatching(/^\/images\//),
					width: expect.any(Number),
					height: expect.any(Number),
				});
			}
			expect(partner.discountPercent).toBeGreaterThan(0);
			expect(partner.discountPercent).toBeLessThan(100);
		},
	);
});

describe("partnerCheckoutUrl", () => {
	it("adds the promotion code so Stripe applies it on arrival", () => {
		const url = new URL(
			partnerCheckoutUrl("https://buy.stripe.com/abc123", "IAFKIT25"),
		);

		expect(url.origin + url.pathname).toBe("https://buy.stripe.com/abc123");
		expect(url.searchParams.get("prefilled_promo_code")).toBe("IAFKIT25");
	});
});

describe("discountedAmount", () => {
	it("applies the percentage to the list price", () => {
		expect(discountedAmount(39, 25)).toBe(29.25);
		expect(discountedAmount(48, 25)).toBe(36);
	});

	it("rounds to the penny", () => {
		expect(discountedAmount(39, 15)).toBe(33.15);
		expect(discountedAmount(39, 33)).toBe(26.13);
	});
});

describe("formatPrice", () => {
	it("drops pence for whole pounds", () => {
		expect(formatPrice(39)).toBe("£39");
	});

	it("shows pence otherwise", () => {
		expect(formatPrice(29.25)).toBe("£29.25");
		expect(formatPrice(29.5)).toBe("£29.50");
	});
});
