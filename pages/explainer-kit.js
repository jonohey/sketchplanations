import ExplainerKitLanding from "components/ExplainerKitLanding";

const ExplainerKit = () => <ExplainerKitLanding />;

// Use custom layout (no global header/footer)
ExplainerKit.getLayout = (page) => page;

export default ExplainerKit;
