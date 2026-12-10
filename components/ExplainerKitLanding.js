import { track } from "@vercel/analytics";
import {
	Check,
	CircleAlert,
	Download,
	FileText,
	Layers,
	Lightbulb,
	Palette,
	Search,
	Shield,
	Target,
} from "lucide-react";
import { Inter, Libre_Baskerville } from "next/font/google";
import Head from "next/head";
import Image from "next/image";
import Link from "next/link";

import styles from "styles/landing.module.css";

import DraggableIconsCanvas from "components/DraggableIconsCanvas";
import JsonLd from "components/JsonLd";
import {
	discountedAmount,
	formatPrice,
	partnerCheckoutUrl,
} from "helpers/explainerKitPartners";
import {
	EXPLAINER_KIT_IMAGE,
	EXPLAINER_KIT_PRICES,
	EXPLAINER_KIT_URL,
	buildExplainerKitGraph,
} from "helpers/structuredData";
import explainerKitAssetPageImage from "images/explainer-kit/explainer-kit-asset-page.png";
import explainerKitCopyPasteImage from "images/explainer-kit/explainer-kit-copy-paste.png";
import explainerKitHeroImage from "images/explainer-kit/explainer-kit-hero-flying.png";

const inter = Inter({
	subsets: ["latin"],
	weight: ["400", "500", "600", "700"],
	variable: "--lp-font-sans",
});

const libreBaskerville = Libre_Baskerville({
	subsets: ["latin"],
	weight: ["400", "700"],
	style: ["normal", "italic"],
	variable: "--lp-font-serif",
});

const sketchIconPath = (folder, id) =>
	`/images/explainer-kit/${folder}/${id}@0.5x.png`;

// The canvas shuffles these and shows as many as fit, so the pool can be larger
// than what is visible at once.
const sketchIcons = [
	...[
		["angry", 1.3],
		["anxious", 1.3],
		["bored-on-phone", 1.3],
		["calendar-plan", 1.15],
		["cogs-2", 0.85],
		["impatient", 1.3],
		["knotty-thought-2", 0.85],
		["lightbulb-partial", 0.9],
		["metal-detecting", 1.5],
		["puzzling", 1.3],
		["sad", 1],
		["singing", 1],
		["slot-machine", 1.2],
		["thinking-hard-person", 1.3],
		["up-down-chart", 1.1],
		["writing", 1.1],
	].map(([id, scale]) => ({
		src: sketchIconPath("sketch-icons", id),
		scale,
	})),
	...[
		["artist-painting-at-easel", 1.5],
		["backpacker-walking", 1.4],
		["brain", 1],
		["burned-out", 1.4],
		["chest", 1],
		["choir-singing", 1.4],
		["choose-path", 1.2],
		["compass-modern-up", 1],
		["exclaiming", 1.5],
		["helping-hand", 1.4],
		["iceberg", 1.5],
		["juggling-8-repetition", 1.3],
		["magnifying-glass", 1],
		["maze", 1.3],
		["obstacle", 1.4],
		["person-designing-at-whiteboard", 1.5],
		["person-holding-scale", 1.2],
		["puzzle-three", 1],
		["pyramid-three", 1.2],
		["rocket-launch", 1.3],
		["runner-headband", 1.2],
		["s-curve-chart", 1.6],
		["speech", 1.4],
		["target-and-bullseye", 1.1],
		["team-table", 1.4],
		["thumbs-up", 1.3],
		["tipping-dominoes", 1.1],
	].map(([id, scale]) => ({ src: sketchIconPath("library", id), scale })),
];

const libraryImage = (id) => `/images/explainer-kit/library/${id}@0.5x.png`;

// A taste of the People category, labelled as in the web library.
const libraryPeople = [
	{ id: "angry", label: "Angry", alt: "Hand-drawn angry person" },
	{ id: "anxious", label: "Anxious", alt: "Hand-drawn anxious person" },
	{
		id: "artist-painting-at-easel",
		label: "Artist painting at an easel",
		alt: "Hand-drawn artist painting at an easel",
	},
	{
		id: "backpacker-walking",
		label: "Backpacker — walking",
		alt: "Hand-drawn backpacker walking",
	},
	{
		id: "bored-computer",
		label: "Bored at computer",
		alt: "Hand-drawn person bored at a computer",
	},
	{
		id: "burned-out",
		label: "Burned out",
		alt: "Hand-drawn burned-out person",
	},
	{
		id: "choir-singing",
		label: "Choir singing",
		alt: "Hand-drawn choir singing",
	},
	{
		id: "giving-collecting-feedback",
		label: "Giving and collecting feedback",
		alt: "Hand-drawn people giving and collecting feedback",
	},
	{
		id: "team-table",
		label: "Team — at a table",
		alt: "Hand-drawn team sitting at a table",
	},
	{
		id: "speech",
		label: "Speech — presentation",
		alt: "Hand-drawn person giving a presentation",
	},
	{ id: "helping-hand", label: "Helping hand", alt: "Hand-drawn helping hand" },
	{
		id: "person-designing-at-whiteboard",
		label: "Person — whiteboard",
		alt: "Hand-drawn person designing at a whiteboard",
	},
];

const libraryCategories = [
	{
		title: "Icons and objects",
		count: "80+",
		text: "Lightbulbs, calendars, arrows and checkmarks for when only an icon will do.",
		images: [
			{ id: "lightbulb-full", alt: "Glowing yellow lightbulb" },
			{ id: "brain", alt: "Hand-drawn brain" },
			{ id: "calendar", alt: "Wall calendar" },
		],
	},
	{
		title: "Metaphors",
		count: "35+",
		text: "Forks in the road, obstacles and launches for progress, choices and risk.",
		images: [
			{
				id: "choose-path",
				alt: "Tangled line leading to a choice of three outcomes",
			},
			{ id: "obstacle", alt: "Person facing a tall wall" },
			{ id: "rocket-launch", alt: "Red rocket launching" },
		],
	},
	{
		title: "Frameworks and diagrams",
		count: "30+",
		text: "Pyramids, S-curves, icebergs and loops, ready to label your own way.",
		images: [
			{ id: "pyramid-three", alt: "Pyramid with three layers" },
			{
				id: "s-curve-chart",
				alt: "S-curve chart with a second curve beginning",
			},
			{ id: "iceberg", alt: "Iceberg" },
		],
	},
	{
		title: "Simple backgrounds",
		count: "15+",
		text: "Subtle scenes to give a slide a little extra warmth.",
		images: [
			{ id: "bookcase-md", alt: "Bookcase full of books" },
			{ id: "desert-island", alt: "Palm tree on a desert island" },
		],
	},
];

const baseCheckoutUrl = "https://buy.stripe.com/6oU00j1yZ9w2go90Rh1Fe0a";

const description =
	"250+ hand-drawn people, icons, metaphors, frameworks and backgrounds to copy or download into your slides, docs and talks. Browse and search the web library. Commercial use included.";

const title = "Explainer Kit: hand-drawn visuals to get your message across";

const imageAlt =
	"A hand-drawn red rocket launching beside the words Sketchplanations Explainer Kit";

const faqItems = [
	{
		q: "How do I get access?",
		a: "After you buy, you'll get an email with a sign-in link to the web library. You can sign back in any time with the email you paid with.",
	},
	{
		q: "How is this different from the website?",
		a: "The Explainer Kit is a library of high-resolution, presentation-ready elements with transparent backgrounds that you can combine to explain ideas clearly. You can still find individual concept sketches on the website.",
	},
	{
		q: "What format do the visuals come in?",
		a: "Transparent PNGs, in full and half size. Copy them from the web library or download them, then drop them into slides, documents or design tools.",
	},
	{
		q: "Are updates included?",
		a: "Yes. New visuals are added to the library regularly at no extra cost.",
	},
	{
		q: "Can I use it commercially?",
		a: "Yes. Use the visuals in client decks, presentations, courses, books, websites and marketing, and edit them to fit. You can't resell or share the files, use them in logos, or use them to train AI. See the full kit licence.",
		link: { href: "/kit/licence", text: "full kit licence" },
	},
	{
		q: "Can I use it with my coding agent?",
		a: "Yes. The kit has an agent skill for Claude Code and similar tools, so your agent can find and use the visuals. See how to use it with your coding agent.",
		link: { href: "/kit/skill", text: "use it with your coding agent" },
	},
	{
		q: "Can my team use it?",
		a: "Each licence is for one named person. For colleagues or a team licence, email jono.hey@gmail.com.",
		email: "jono.hey@gmail.com",
	},
	{
		q: "Can I customise the visuals?",
		a: "The kit focuses on ready-to-use PNG visuals that work out of the box. Editable versions may come later based on feedback.",
	},
];

// Prices are tax-exclusive: Stripe Managed Payments adds VAT at checkout
// depending on where the buyer is.
const VAT_NOTE = "plus VAT where it applies";

const listPrice = Number(
	EXPLAINER_KIT_PRICES.find(({ currency }) => currency === "GBP").amount,
);

// The members' library is a separate app served at /kit by a proxy, so link
// with a plain <a> rather than next/link.
const KIT_LIBRARY_PATH = "/kit";

const trackSignIn = (location) => () => {
	track("Explainer-kit-sign-in", { location });
};

const scrollToId = (id) => (e) => {
	e.preventDefault();
	const reduceMotion = window.matchMedia(
		"(prefers-reduced-motion: reduce)",
	).matches;
	document
		.getElementById(id)
		?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
};

// Renders the plain-text answer, turning the licence phrase or email address
// into a link. The same text feeds the FAQPage structured data.
const FaqAnswer = ({ item: { a, link, email } }) => {
	const linked = link?.text ?? email;
	if (!linked) return a;

	const [before, after] = a.split(linked);
	return (
		<>
			{before}
			<a
				href={link ? link.href : `mailto:${email}`}
				className={`${styles["lp-text-accent"]} underline`}
			>
				{linked}
			</a>
			{after}
		</>
	);
};

// Welcomes a partner's members above the hero. Rendered only on partner pages.
const PartnerBanner = ({ partner }) => (
	<section
		aria-label={`${partner.audience} offer`}
		className={styles["lp-partner-banner"]}
	>
		<div
			className={`${styles["lp-container"]} ${styles["lp-partner-banner-inner"]} max-w-5xl`}
		>
			<div className={styles["lp-partner-logo"]}>
				<Image {...partner.logo} alt={partner.logoAlt} sizes="72px" />
			</div>
			<div className={styles["lp-partner-text"]}>
				<p className={styles["lp-partner-heading"]}>
					Welcome, {partner.audience}
				</p>
				<p className={styles["lp-prose"]}>
					Your {partner.discountPercent}% member discount will be added at
					checkout.
				</p>
				<p className={`text-sm ${styles["lp-text-muted"]} mt-1`}>
					If it doesn&apos;t show, just enter the code shown on{" "}
					{partner.codeSource}.
				</p>
			</div>
			{partner.illustration && (
				<div className={styles["lp-partner-illustration"]}>
					{/* Decorative: the banner text carries the message */}
					<Image {...partner.illustration} alt="" sizes="136px" />
				</div>
			)}
		</div>
	</section>
);

// The Explainer Kit landing page. With a `partner` (from
// helpers/explainerKitPartners), it adds a welcome banner, shows the discounted
// price, applies the partner's code at checkout and keeps the page out of
// search. Everything else is shared, so changes here reach every partner page.
const ExplainerKitLanding = ({ partner }) => {
	const checkoutUrl = partner
		? partnerCheckoutUrl(baseCheckoutUrl, partner.promoCode)
		: baseCheckoutUrl;
	const price = partner
		? discountedAmount(listPrice, partner.discountPercent)
		: listPrice;
	const priceLabel = formatPrice(price);
	const pageTitle = partner
		? `Explainer Kit: ${partner.discountPercent}% off for ${partner.audience}`
		: title;
	const pageUrl = partner
		? `${EXPLAINER_KIT_URL}/${partner.slug}`
		: EXPLAINER_KIT_URL;

	const trackCheckout = (location) => () => {
		track(
			"Explainer-kit-checkout",
			partner ? { location, partner: partner.slug } : { location },
		);
	};

	return (
		<div
			className={`${styles["landing-page"]} min-h-screen flex flex-col ${inter.variable} ${libreBaskerville.variable}`}
		>
			<Head>
				<title>{pageTitle}</title>
				<meta name="description" content={description} />
				{/* Partner pages are noindex with no canonical: pointing a noindex
				    page's canonical at /explainer-kit risks Google applying the
				    noindex to the main page. next.config.mjs also sends an
				    X-Robots-Tag header for them. */}
				{partner ? (
					<meta name="robots" content="noindex, nofollow" />
				) : (
					<link rel="canonical" href={EXPLAINER_KIT_URL} />
				)}

				{/* Open Graph Meta Tags */}
				<meta key="og:title" property="og:title" content={pageTitle} />
				<meta property="og:description" content={description} />
				<meta property="og:url" content={pageUrl} />
				<meta property="og:locale" content="en_GB" />
				<meta property="og:type" content="product" />
				<meta property="og:image" content={EXPLAINER_KIT_IMAGE} />
				<meta property="og:image:type" content="image/png" />
				<meta property="og:image:width" content="1200" />
				<meta property="og:image:height" content="630" />
				<meta property="og:image:alt" content={imageAlt} />
				{!partner && (
					<>
						<meta property="product:availability" content="in stock" />
						{EXPLAINER_KIT_PRICES.flatMap(({ amount, currency }) => [
							<meta
								key={`amount-${currency}`}
								property="product:price:amount"
								content={amount}
							/>,
							<meta
								key={`currency-${currency}`}
								property="product:price:currency"
								content={currency}
							/>,
						])}
					</>
				)}

				{/* Twitter Card Meta Tags */}
				<meta name="twitter:card" content="summary_large_image" />
				<meta name="twitter:title" content={pageTitle} />
				<meta name="twitter:description" content={description} />
				<meta name="twitter:image" content={EXPLAINER_KIT_IMAGE} />
				<meta name="twitter:image:alt" content={imageAlt} />
			</Head>

			{/* The product's structured data belongs to /explainer-kit alone. */}
			{!partner && (
				<JsonLd data={buildExplainerKitGraph({ description, faq: faqItems })} />
			)}

			{/* Landing Page Header */}
			<header className={styles["lp-header"]}>
				<div
					className={`${styles["lp-container"]} ${styles["lp-header-bar"]} max-w-5xl`}
				>
					<Link href="/" className={styles["lp-header-brand"]}>
						{/* eslint-disable-next-line @next/next/no-img-element */}
						<img
							src="/logo.svg"
							alt="Sketchplanations"
							className={styles["lp-header-logo"]}
						/>
					</Link>
					<div className={styles["lp-header-actions"]}>
						<a
							href={KIT_LIBRARY_PATH}
							onClick={trackSignIn("header")}
							className={`${styles["lp-link"]} ${styles["lp-header-sign-in"]}`}
						>
							Sign in
						</a>
						<a
							href={checkoutUrl}
							onClick={trackCheckout("header")}
							className={`${styles["lp-btn-cta"]} ${styles["lp-header-cta"]}`}
						>
							Get the kit
						</a>
					</div>
				</div>
			</header>

			{partner && <PartnerBanner partner={partner} />}

			<main className="flex-1">
				{/* Hero Section */}
				<section
					id="hero"
					className={`px-4 pt-6 pb-6 md:px-8 md:pt-10 md:pb-8 ${styles["lp-bg-gradient"]}`}
				>
					<div className={`${styles["lp-container"]} max-w-5xl`}>
						<div className="grid lg:grid-cols-2 gap-6 lg:gap-10 items-center">
							{/* Text content */}
							<div>
								<p
									className={`text-sm font-semibold uppercase tracking-wider mb-4 ${styles["lp-text-accent"]}`}
								>
									Version 1 now available
								</p>
								<h1 className={`${styles["lp-heading-xl"]} mb-4`}>
									Visual tools to explain ideas clearly
								</h1>
								<p
									className={`text-lg md:text-xl ${styles["lp-text-muted"]} leading-relaxed mb-4`}
								>
									The Sketchplanations Explainer Kit is a growing web library of
									hand-drawn visuals you can copy or download straight into your
									work.
								</p>
								<p className={`text-lg ${styles["lp-prose"]} mb-5 max-w-xl`}>
									Make complex ideas easier to explain and easier to remember.
								</p>
								{/* Side by side from sm, keeping each label on one line; the
								    second button moves below when the column is too narrow. */}
								<div
									className={`${styles["lp-hero-actions"]} flex flex-col sm:flex-row sm:flex-wrap gap-4`}
								>
									<a
										href={checkoutUrl}
										onClick={trackCheckout("hero")}
										className={`${styles["lp-btn-cta"]} ${styles["lp-btn-cta-lg"]} sm:whitespace-nowrap`}
									>
										Get the kit for {priceLabel}
									</a>
									<a
										href="#whats-included"
										onClick={scrollToId("whats-included")}
										className={`${styles["lp-btn-outline"]} sm:whitespace-nowrap`}
									>
										See what&apos;s included
									</a>
								</div>
								<p className={`text-sm ${styles["lp-text-muted"]} mt-4`}>
									250+ visuals &middot; One-time purchase, {VAT_NOTE} &middot;
									Free updates
								</p>
								<p
									className={`text-sm ${styles["lp-text-muted"]} mt-2 flex items-center gap-1`}
								>
									<Check className={`w-4 h-4 ${styles["lp-text-accent"]}`} />
									30-day money-back guarantee
								</p>
							</div>

							{/* Hero image */}
							<div className="flex justify-center">
								<Image
									src={explainerKitHeroImage}
									alt="A hand-drawn person flying with jet engines on a wing, leaving trails behind"
									className="w-full max-w-xs lg:max-w-sm h-auto"
									sizes="(min-width: 1024px) 384px, 320px"
									priority
									placeholder="blur"
								/>
							</div>
						</div>
					</div>
				</section>

				{/* Problems Section */}
				<section
					id="problems"
					className={`${styles["lp-section"]} ${styles["lp-bg-secondary"]}`}
				>
					<div className={`${styles["lp-container"]} max-w-4xl`}>
						<div className="text-center mb-12">
							<h2
								className={`${styles["lp-heading"]} text-3xl md:text-4xl mb-4`}
							>
								The problems you&apos;re facing
							</h2>
							<p
								className={`text-lg ${styles["lp-text-muted"]} max-w-2xl mx-auto mb-2`}
							>
								You know what you want to say. But getting it to land is harder,
								and can be more work, than you&apos;d like it to be.
							</p>
							<p
								className={`text-lg ${styles["lp-text-muted"]} max-w-2xl mx-auto`}
							>
								This kit is for you if:
							</p>
						</div>

						<div className="grid md:grid-cols-2 gap-6 mb-8">
							{[
								{
									text: "You're not sure of the best way to get your message to really land",
								},
								{
									text: "You want people to relate emotionally to your content",
								},
								{
									text: "Your message is complex and you'd like to help people get it",
								},
								{
									text: 'You\'re tired of visuals that feel stale, cheesy, or overly "business-y"',
								},
								{
									text: "You'd like to add a personal, human touch — but drawing isn't your strength",
								},
								{
									text: "You want to leverage the best of Sketchplanations for your work",
								},
								{ text: "You want to bring your content to life" },
							].map((problem, index) => (
								<div key={index} className={`${styles["lp-card"]} p-6`}>
									<div className="flex gap-4">
										<div className={styles["lp-icon-container"]}>
											<CircleAlert />
										</div>
										<p className={styles["lp-prose"]}>{problem.text}</p>
									</div>
								</div>
							))}
						</div>

						<div className={`text-center ${styles["lp-prose"]}`}>
							<p>
								Sometimes the hard part isn&apos;t the idea—it&apos;s explaining
								it well.
							</p>
						</div>
					</div>
				</section>

				{/* What this kit is */}
				<section id="what-it-is" className={styles["lp-section"]}>
					<div className={`${styles["lp-container"]} max-w-4xl`}>
						<div className="grid lg:grid-cols-2 gap-12 items-center">
							<div>
								<h2
									className={`${styles["lp-heading"]} text-3xl md:text-4xl mb-6`}
								>
									What this kit is
								</h2>
								<p className={`text-lg ${styles["lp-prose"]} mb-6`}>
									The Sketchplanations Explainer Kit is a growing web library of{" "}
									<strong>clear, approachable, reusable visuals</strong> you can
									copy or download straight into your slides, documents or
									articles to help your ideas land.
								</p>
								<p className={`text-lg ${styles["lp-prose"]} mb-8`}>
									It is designed for people who already know what they want to
									say, but want help saying it more clearly, memorably, and
									confidently, without the hassle of drawing.
								</p>

								<p
									className={`text-lg font-semibold ${styles["lp-text-primary"]} mb-4`}
								>
									Use it to:
								</p>
								<div className="space-y-3">
									{[
										{ icon: Lightbulb, text: "Explain complex ideas simply" },
										{ icon: Palette, text: "Add interest without gimmicks" },
										{
											icon: Target,
											text: "Make your thinking easier to follow",
										},
									].map((item, index) => (
										<div key={index} className="flex items-start gap-3">
											<div
												className={`${styles["lp-icon-container-highlight"]} ${styles["lp-icon-container"]}`}
											>
												<item.icon />
											</div>
											<span className={`text-lg ${styles["lp-prose"]}`}>
												{item.text}
											</span>
										</div>
									))}
								</div>
							</div>

							<div
								className={`rounded-2xl p-4 sm:p-6 lg:p-8 ${styles["lp-gradient-warm"]}`}
							>
								<div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3 md:gap-4">
									{[
										{
											name: "thinking-hard-person",
											alt: "Person thinking hard",
										},
										{ name: "lightbulb-partial", alt: "Lightbulb half lit" },
										{ name: "puzzling", alt: "Person puzzling over something" },
										{ name: "up-down-chart", alt: "Chart going up and down" },
									].map((icon) => (
										<div
											key={icon.name}
											className={`${styles["lp-card"]} p-3 relative aspect-square`}
										>
											<Image
												src={`/images/explainer-kit/sketch-icons/${icon.name}@0.5x.png`}
												alt={icon.alt}
												fill
												sizes="(min-width: 1024px) 160px, (min-width: 640px) 20vw, 40vw"
												className="object-contain p-3"
											/>
										</div>
									))}
								</div>
							</div>
						</div>
					</div>
				</section>

				{/* A look inside the library */}
				<section
					id="inside-the-library"
					className={`${styles["lp-section"]} ${styles["lp-bg-secondary"]}`}
				>
					<div className={`${styles["lp-container"]} max-w-5xl`}>
						<div className="text-center mb-10">
							<h2
								className={`${styles["lp-heading"]} text-3xl md:text-4xl mb-4`}
							>
								A look inside the library
							</h2>
							<p
								className={`text-lg ${styles["lp-text-muted"]} max-w-2xl mx-auto`}
							>
								People for every mood and moment, plus icons, metaphors and
								frameworks to build your story around.
							</p>
						</div>

						<h3
							className={`text-sm font-semibold uppercase tracking-wider mb-4 ${styles["lp-text-accent"]}`}
						>
							People (90+)
						</h3>
						<p className={`${styles["lp-prose"]} mb-6 max-w-2xl`}>
							Friendly hand-drawn figures for teams, audiences, customers and
							characters in your story. A few of them:
						</p>
						<ul className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 sm:gap-3 md:gap-4 mb-12">
							{libraryPeople.map((person) => (
								<li
									key={person.id}
									className={`${styles["lp-card"]} p-3 flex flex-col items-center`}
								>
									<div className="relative w-full aspect-square">
										<Image
											src={libraryImage(person.id)}
											alt={person.alt}
											fill
											sizes="(min-width: 1024px) 140px, (min-width: 768px) 15vw, (min-width: 640px) 22vw, 30vw"
											className="object-contain"
										/>
									</div>
									<span
										className={`text-xs text-center mt-2 ${styles["lp-text-muted"]}`}
									>
										{person.label}
									</span>
								</li>
							))}
						</ul>

						<div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
							{libraryCategories.map((category) => (
								<div
									key={category.title}
									className={`${styles["lp-card"]} p-5`}
								>
									<div className="flex items-center justify-center gap-2 h-24 mb-4">
										{category.images.map(({ id, alt }) => (
											<div key={id} className="relative h-full flex-1">
												<Image
													src={libraryImage(id)}
													alt={alt}
													fill
													sizes="96px"
													className="object-contain"
												/>
											</div>
										))}
									</div>
									<h3
										className={`font-semibold ${styles["lp-text-primary"]} mb-1`}
									>
										{category.title}{" "}
										<span className={styles["lp-text-muted"]}>
											({category.count})
										</span>
									</h3>
									<p className={`text-sm ${styles["lp-text-muted"]}`}>
										{category.text}
									</p>
								</div>
							))}
						</div>

						<div className="grid md:grid-cols-2 gap-8 items-center">
							<div className="rounded-xl overflow-hidden shadow-md">
								<Image
									src={explainerKitAssetPageImage}
									alt="A visual in the web library, with its description, tags, and buttons to copy it to the clipboard or download it as a PNG"
									className="w-full h-auto"
									sizes="(min-width: 768px) 480px, 100vw"
									placeholder="blur"
								/>
							</div>
							<div>
								<h3
									className={`${styles["lp-heading"]} text-2xl md:text-3xl mb-4`}
								>
									Find it, copy it, drop it in
								</h3>
								<p className={`text-lg ${styles["lp-prose"]} mb-4`}>
									Every visual has its own page with a description and tags, so
									you can search by what you want to say, not just by
									what&apos;s drawn.
								</p>
								<p className={`text-lg ${styles["lp-prose"]}`}>
									Copy it straight to your clipboard, or download a transparent
									PNG in full or half size.
								</p>
							</div>
						</div>
					</div>
				</section>

				{/* What's included */}
				<section
					id="whats-included"
					className={`${styles["lp-section"]} ${styles["lp-bg-primary"]} scroll-mt-16`}
				>
					<div className={`${styles["lp-container"]} max-w-4xl`}>
						<div className="text-center mb-12">
							<h2
								className={`${styles["lp-heading"]} text-3xl md:text-4xl mb-4`}
							>
								What&apos;s included
							</h2>
							<p className="text-lg opacity-90 max-w-2xl mx-auto">
								Everything you need to start creating clearer explanations
								immediately.
							</p>
						</div>

						<div className="grid md:grid-cols-2 gap-6 mb-12">
							{[
								{
									icon: Layers,
									title: "250+ visuals and growing",
									description:
										"People, icons, metaphors, frameworks and backgrounds, with new visuals added over time at no extra cost",
								},
								{
									icon: Search,
									title: "A searchable web library",
									description:
										"Browse by category or search by what you want to say, and see the latest additions",
								},
								{
									icon: Download,
									title: "Copy or download",
									description:
										"Transparent PNGs in full and half size, ready for PowerPoint, Google Slides, Keynote, Figma or Canva",
								},
								{
									icon: FileText,
									title: "Commercial licence",
									description:
										"Use them in client work, presentations, courses, books and websites, and edit them to fit",
								},
							].map((item, index) => (
								<div key={index} className={`${styles["lp-card-primary"]} p-6`}>
									<div className="flex gap-4">
										<div
											className={`flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center ${styles["lp-bg-highlight-solid"]}`}
										>
											<item.icon
												className={`w-6 h-6 ${styles["lp-text-highlight-foreground"]}`}
											/>
										</div>
										<div>
											<h3 className="text-xl font-semibold mb-2">
												{item.title}
											</h3>
											<p className="opacity-90">{item.description}</p>
										</div>
									</div>
								</div>
							))}
						</div>

						<div
							className={`${styles["lp-card-primary"]} rounded-2xl p-8 text-center`}
						>
							<h3 className="text-xl font-semibold mb-6">
								I thought about the types of visuals that help most in
								presentations.
								<br />
								Visual types include:
							</h3>
							<div className="flex flex-wrap justify-center gap-3">
								{[
									"People and characters (90+)",
									"Icons and objects (80+)",
									"Metaphors (35+)",
									"Frameworks and diagrams (30+)",
									"Simple backgrounds (15+)",
								].map((format, index) => (
									<span key={index} className={styles["lp-badge"]}>
										<Check
											className={`w-5 h-5 ${styles["lp-text-highlight"]}`}
										/>
										{format}
									</span>
								))}
							</div>
						</div>

						<DraggableIconsCanvas icons={sketchIcons} />

						<p className="text-center mt-8 opacity-90">
							All content is designed to be mixed, reused, and adapted across
							your talks, workshops, and internal communication. Make it work
							for you.
						</p>
					</div>
				</section>

				{/* Dead simple to use */}
				<section id="how-to-use" className={styles["lp-section"]}>
					<div className={`${styles["lp-container"]} max-w-5xl`}>
						<div className="text-center mb-12">
							<h2
								className={`${styles["lp-heading"]} text-3xl md:text-4xl mb-4`}
							>
								Dead simple to use
							</h2>
							<p className={`text-lg ${styles["lp-text-muted"]}`}>
								No learning curve. Just find what you need and drop it in.
							</p>
						</div>

						<div className="flex flex-col items-center gap-8 max-w-lg mx-auto">
							<div className="rounded-xl overflow-hidden shadow-md w-full">
								<Image
									src={explainerKitCopyPasteImage}
									alt="A visual being copied from the library and pasted into a slide"
									className="w-full h-auto"
									sizes="(min-width: 512px) 512px, 100vw"
									placeholder="blur"
								/>
							</div>
							<ol className="space-y-5 w-full">
								{[
									{
										icon: Search,
										title: "Browse or search the web library",
										text: "Find people, icons, metaphors, frameworks and backgrounds by category, or search for what you want to say.",
									},
									{
										icon: Download,
										title: "Copy or download",
										text: "Copy a visual straight to your clipboard or download it as a transparent PNG.",
									},
									{
										icon: Layers,
										title: "Drop it into your work",
										text: "Paste or drag it into your slides, docs or articles, then mix and resize to suit.",
									},
								].map((step, index) => (
									<li key={index} className="flex gap-4">
										<div className={styles["lp-icon-container"]}>
											<step.icon />
										</div>
										<div>
											<p
												className={`font-semibold ${styles["lp-text-primary"]}`}
											>
												{step.title}
											</p>
											<p className={styles["lp-text-muted"]}>{step.text}</p>
										</div>
									</li>
								))}
							</ol>
						</div>
					</div>
				</section>

				{/* Why this helps */}
				<section id="why-it-helps" className={styles["lp-section"]}>
					<div className={`${styles["lp-container"]} max-w-4xl`}>
						<div className="text-center mb-12">
							<h2
								className={`${styles["lp-heading"]} text-3xl md:text-4xl mb-4`}
							>
								Why this helps your ideas land
							</h2>
							<p className={`text-lg ${styles["lp-text-muted"]}`}>
								Visuals are not just decoration.
							</p>
						</div>

						<div className="grid md:grid-cols-2 gap-6 mb-8">
							{[
								{ text: "Guide attention" },
								{ text: "Bring structure" },
								{ text: "Create emotional connection" },
								{ text: "Make your ideas sticky" },
								{ text: "Reduce cognitive load" },
							].map((benefit, index) => (
								<div
									key={index}
									className={`p-6 rounded-xl ${styles["lp-gradient-subtle"]}`}
								>
									<div className="flex items-center gap-4">
										<div className={styles["lp-icon-container"]}>
											<Check />
										</div>
										<span
											className={`font-semibold ${styles["lp-text-primary"]} text-lg`}
										>
											{benefit.text}
										</span>
									</div>
								</div>
							))}
						</div>

						<p className={`text-center text-lg ${styles["lp-prose"]}`}>
							The Explainer Kit helps people{" "}
							<strong>follow your thinking</strong>, not just look at it (or
							worse, glaze over).
						</p>
					</div>
				</section>

				<section
					id="what-it-helps-you-do"
					className={`${styles["lp-section"]} ${styles["lp-bg-secondary"]}`}
				>
					<div className={`${styles["lp-container"]} max-w-4xl`}>
						<div className="text-center mb-12">
							<h2
								className={`${styles["lp-heading"]} text-3xl md:text-4xl mb-4`}
							>
								What the Explainer Kit helps you do
							</h2>
						</div>

						<div className="space-y-4">
							{[
								"Get your message across more effectively",
								"Make presentations feel more human and engaging",
								"Spend less time fiddling with slides",
								"Bring ideas to life without needing to draw",
							].map((benefit, index) => (
								<div
									key={index}
									className={`flex items-center gap-4 p-5 rounded-xl ${styles["lp-gradient-subtle"]}`}
								>
									<div className={styles["lp-icon-container"]}>
										<Check />
									</div>
									<span
										className={`font-semibold ${styles["lp-text-primary"]}`}
									>
										{benefit}
									</span>
								</div>
							))}
						</div>
					</div>
				</section>

				{/* Where this comes from */}
				<section id="background" className={styles["lp-section"]}>
					<div className={`${styles["lp-container"]} max-w-3xl text-center`}>
						<h2 className={`${styles["lp-heading"]} text-3xl md:text-4xl mb-6`}>
							Where this comes from
						</h2>
						<p className={`text-lg ${styles["lp-prose"]} mb-6`}>
							This kit is built on more than a decade of{" "}
							<strong>Sketchplanations</strong> — a long-running project focused
							on explaining ideas clearly through simple visuals.
						</p>
						<p className={`text-lg ${styles["lp-prose"]} mb-8`}>
							It draws on experience explaining{" "}
							<strong>over 1,000 concepts</strong> to a large global audience,
							and on professional work centred on helping ideas land.
						</p>

						<div className="flex flex-wrap justify-center gap-8 text-center">
							<div className={styles["lp-stat"]}>
								<div className={styles["lp-stat-value"]}>1,000+</div>
								<div className={styles["lp-stat-label"]}>
									Sketchplanations created
								</div>
							</div>
							<div className={styles["lp-stat"]}>
								<div className={styles["lp-stat-value"]}>13+</div>
								<div className={styles["lp-stat-label"]}>Years of visuals</div>
							</div>
						</div>
					</div>
				</section>

				{/* FAQ */}
				<section
					id="faq"
					className={`${styles["lp-section"]} ${styles["lp-bg-secondary"]}`}
				>
					<div className={`${styles["lp-container"]} max-w-3xl`}>
						<h2
							className={`${styles["lp-heading"]} text-3xl md:text-4xl mb-8 text-center`}
						>
							FAQ
						</h2>
						<dl className="space-y-6">
							{faqItems.map((item) => (
								<div key={item.q}>
									<dt
										className={`font-semibold ${styles["lp-text-primary"]} text-lg mb-1`}
									>
										{item.q}
									</dt>
									<dd
										className={`${styles["lp-prose"]} ${styles["lp-text-muted"]}`}
									>
										<FaqAnswer item={item} />
									</dd>
								</div>
							))}
						</dl>
						<p className={`text-center ${styles["lp-text-muted"]} mt-8`}>
							What am I missing? Let me know:{" "}
							<a
								href="mailto:jono.hey@gmail.com"
								className={`${styles["lp-text-accent"]} underline`}
							>
								jono.hey@gmail.com
							</a>
						</p>
					</div>
				</section>

				{/* Buy */}
				<section id="buy" className={`${styles["lp-section"]} scroll-mt-16`}>
					<div className={`${styles["lp-container"]} max-w-md`}>
						<div className={`${styles["lp-card"]} rounded-3xl overflow-hidden`}>
							<div className={`p-8 text-center ${styles["lp-bg-primary"]}`}>
								<p className="text-sm font-semibold uppercase tracking-wider opacity-90 mb-2">
									Sketchplanations Explainer Kit
								</p>
								<div className="flex items-baseline justify-center gap-2 mb-2">
									{partner && (
										<span className={styles["lp-price-original"]}>
											<span className="sr-only">Was </span>
											{formatPrice(listPrice)}
										</span>
									)}
									<span className={styles["lp-price-current"]}>
										{partner && <span className="sr-only">Now </span>}
										{priceLabel}
									</span>
								</div>
								<p className="text-sm opacity-90">
									{partner &&
										`${partner.discountPercent}% ${partner.name} member discount · `}
									One-time purchase, {VAT_NOTE}
								</p>
							</div>

							<div className="p-8">
								<ul className="space-y-3 mb-6">
									{[
										"Access to the web library of 250+ visuals",
										"Search, browse, copy or download transparent PNGs",
										"Free updates as new visuals are added",
										"Commercial-use licence for one named person",
									].map((perk, index) => (
										<li key={index} className={styles["lp-check-item"]}>
											<div className={styles["lp-check-icon"]}>
												<Check />
											</div>
											<span>{perk}</span>
										</li>
									))}
								</ul>

								<p className={`text-sm ${styles["lp-text-muted"]} mb-6`}>
									After you buy, you&apos;ll get an email with a sign-in link to
									the web library. You can sign back in any time with the email
									you paid with.
								</p>

								<div className="text-center mb-4">
									<a
										href={checkoutUrl}
										onClick={trackCheckout("buy-card")}
										className={styles["lp-btn-cta"]}
									>
										Get the kit for {priceLabel}
									</a>
								</div>

								<div
									className={`flex items-center justify-center gap-2 text-sm ${styles["lp-text-muted"]}`}
								>
									<Shield className="w-4 h-4" />
									<span>Secure checkout</span>
								</div>

								<p
									className={`text-sm text-center ${styles["lp-text-muted"]} mt-4`}
								>
									Already bought it?{" "}
									<a
										href={KIT_LIBRARY_PATH}
										onClick={trackSignIn("buy-card")}
										className={styles["lp-link"]}
									>
										Sign in
									</a>
								</p>
							</div>
						</div>
					</div>
				</section>

				{/* Guarantee */}
				<section
					id="guarantee"
					className={`${styles["lp-section"]} ${styles["lp-bg-highlight"]}`}
				>
					<div className={`${styles["lp-container"]} max-w-3xl text-center`}>
						<div
							className={`inline-flex items-center justify-center w-16 h-16 rounded-full mb-6 ${styles["lp-bg-accent-soft"]}`}
						>
							<Shield className={`w-8 h-8 ${styles["lp-text-accent"]}`} />
						</div>

						<h2 className={`${styles["lp-heading"]} text-2xl md:text-3xl mb-4`}>
							30-day money-back guarantee
						</h2>

						<p className={`text-lg ${styles["lp-prose"]} max-w-2xl mx-auto`}>
							If you&apos;re not satisfied, contact me within 30 days for a full
							refund.
						</p>
					</div>
				</section>

				{/* Final CTA */}
				<section
					id="final-cta"
					className={`${styles["lp-section"]} ${styles["lp-bg-primary"]}`}
				>
					<div className={`${styles["lp-container"]} max-w-3xl text-center`}>
						<h2 className={`${styles["lp-heading"]} text-3xl md:text-4xl mb-4`}>
							Important ideas deserve clear visuals
						</h2>
						<p className="text-lg opacity-90 mb-8 max-w-xl mx-auto">
							Don&apos;t let complexity hide your best thinking. Start creating
							explanations that stick with the Sketchplanations Explainer Kit.
						</p>
						<a
							href={checkoutUrl}
							onClick={trackCheckout("final-cta")}
							className={`${styles["lp-btn-highlight"]} ${styles["lp-btn-cta-lg"]}`}
						>
							Get the Explainer Kit for {priceLabel}
						</a>
						<p className="text-sm opacity-90 mt-4">
							One-time purchase, {VAT_NOTE}
						</p>
					</div>
				</section>
			</main>

			{/* Landing Page Footer */}
			<footer className={styles["lp-footer"]}>
				<div className={`${styles["lp-container"]} max-w-5xl`}>
					<p>
						&copy; {new Date().getFullYear()} Sketchplanations. All rights
						reserved.
					</p>
					<div className="flex justify-center gap-4 mt-2">
						<Link href="/">Main site</Link>
						<span>&middot;</span>
						<a href="/kit/licence">Kit licence</a>
						<span>&middot;</span>
						<Link href="/privacy">Privacy</Link>
					</div>
				</div>
			</footer>
		</div>
	);
};

export default ExplainerKitLanding;
