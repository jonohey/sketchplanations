// Partner landing pages, served at /explainer-kit/<key>. Each is the main
// Explainer Kit page plus a welcome banner, with the discounted price shown
// and the partner's code applied at checkout. They are noindex and left out
// of the sitemap and llms.txt; share the link with the partner directly.
//
// Stripe holds the real discount. Keep discountPercent and promoCode in step
// with the promotion code in Stripe: the page shows prices from
// discountPercent, and Stripe charges from promoCode.
//
// To add a partner: create the promotion code in Stripe, add the logo to
// public/images/partners/, and add an entry here.
export const EXPLAINER_KIT_PARTNERS = {
	iaf: {
		// Short name, as in "25% IAF member discount".
		name: "IAF",
		// Who the banner welcomes: "Welcome, IAF members".
		audience: "IAF members",
		logo: { src: "/images/partners/iaf.png", width: 288, height: 233 },
		logoAlt: "International Association of Facilitators (IAF)",
		// Optional decorative kit visual on the right of the banner, from
		// tablet width up. Choose one that suits the partner's audience.
		illustration: {
			src: "/images/explainer-kit/library/juggling-1-explanation@0.5x.png",
			width: 424,
			height: 271,
		},
		discountPercent: 25,
		promoCode: "IAFKIT25",
		// Where members can find the code if it isn't applied automatically.
		codeSource: "the IAF member benefits page",
	},
};

// Adds the partner's promotion code to the Stripe Payment Link, so checkout
// opens with the discount already applied. The Payment Link must allow
// promotion codes.
export const partnerCheckoutUrl = (checkoutUrl, promoCode) => {
	const url = new URL(checkoutUrl);
	url.searchParams.set("prefilled_promo_code", promoCode);
	return url.toString();
};

// Price after a percentage discount, rounded to the penny as Stripe does.
export const discountedAmount = (amount, percent) =>
	Math.round(amount * (100 - percent)) / 100;

// "£39" for whole pounds, "£29.25" otherwise.
export const formatPrice = (amount, currency = "GBP") =>
	new Intl.NumberFormat("en-GB", {
		style: "currency",
		currency,
		minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
	}).format(amount);
