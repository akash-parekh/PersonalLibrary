import addonA11y from "@storybook/addon-a11y";
import addonDocs from "@storybook/addon-docs";
import { definePreview } from "@storybook/react-vite";

import { ThemeDecorator } from "./ThemeDecorator";
import { folioViewports } from "./viewports";

import "@fontsource-variable/inter";
import "@fontsource-variable/playfair-display";

import "../src/styles/tokens.css";
import "../src/styles/themes.css";
import "../src/styles/globals.css";

export default definePreview({
	addons: [addonA11y(), addonDocs()],

	globalTypes: {
		theme: {
			description: "Folio Color Theme",
			toolbar: {
				title: "Theme",
				icon: "paintbrush",
				items: [
					{
						value: "light",
						title: "Light",
						icon: "sun",
					},
					{
						value: "dark",
						title: "Dark",
						icon: "moon",
					},
					{
						value: "system",
						title: "System",
						icon: "browser",
					},
				],
				dynamicTitle: true,
			},
		},
	},

	initialGlobals: {
		theme: "system",
	},

	decorators: [
		(Story, context) => (
			<ThemeDecorator theme={context.globals.theme}>
				<Story />
			</ThemeDecorator>
		),
	],
	parameters: {
		controls: {
			matchers: {
				color: /(background|color)$/i,
				date: /Date$/i,
			},
		},
		viewport: {
			options: folioViewports,
		},
		a11y: {
			test: "error",
			options: {
				runOnly: {
					type: "tag",
					values: [
						"wcag2a",
						"wcag2aa",
						"wcag21a",
						"wcag21aa",
						"wcag22aa",
						"best-practice",
					],
				},
			},
		},
	},
});
