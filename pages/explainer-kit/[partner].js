import ExplainerKitLanding from "components/ExplainerKitLanding";
import { EXPLAINER_KIT_PARTNERS } from "helpers/explainerKitPartners";

// A partner's version of /explainer-kit. Unknown slugs 404 (fallback: false).
const PartnerExplainerKit = ({ slug }) => (
	<ExplainerKitLanding partner={{ slug, ...EXPLAINER_KIT_PARTNERS[slug] }} />
);

// Use custom layout (no global header/footer)
PartnerExplainerKit.getLayout = (page) => page;

export const getStaticPaths = () => ({
	paths: Object.keys(EXPLAINER_KIT_PARTNERS).map((partner) => ({
		params: { partner },
	})),
	fallback: false,
});

export const getStaticProps = ({ params }) => ({
	props: { slug: params.partner },
});

export default PartnerExplainerKit;
