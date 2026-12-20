import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
	appId: "app.folio.personallibrary",
	appName: "Folio",
	webDir: "dist",
	android: { allowMixedContent: false },
};
export default config;
