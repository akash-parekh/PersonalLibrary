import { useEffect, useState } from "react";

import preview from "../../../.storybook/preview";

import styles from "./DesignTokens.module.css";

const colours = [
	{ name: "Canvas", token: "--color-canvas" },
	{ name: "Navigation", token: "--color-navigation" },
	{ name: "Control border", token: "--color-control-border" },
	{ name: "Surface", token: "--color-surface" },
	{ name: "Text", token: "--color-text" },
	{ name: "Secondary Text", token: "--color-text-secondary" },
	{ name: "Accent", token: "--color-accent" },
	{ name: "On Accent", token: "--color-on-accent" },
	{ name: "Border", token: "--color-border" },
	{ name: "Accent subtle", token: "--color-accent-subtle" },
];

type ColourCardProps = {
	name: string;
	token: string;
};

function ColourCard({ name, token }: ColourCardProps) {
	const [value, setValue] = useState("");

	useEffect(() => {
		const root = document.documentElement;
		const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

		const updateValue = () => {
			const resolvedValue = getComputedStyle(root)
				.getPropertyValue(token)
				.trim();

			setValue(resolvedValue.toUpperCase());
		};

		updateValue();

		const observer = new MutationObserver(updateValue);

		observer.observe(root, {
			attributes: true,
			attributeFilter: ["data-theme"],
		});

		mediaQuery.addEventListener("change", updateValue);

		return () => {
			observer.disconnect();
			mediaQuery.removeEventListener("change", updateValue);
		};
	}, [token]);

	return (
		<div className={styles.colourCard}>
			<div
				className={styles.swatch}
				style={{
					backgroundColor: `var(${token})`,
				}}
			/>

			<strong>{name}</strong>
			<span className={styles.colourValue}>{value || "Unresolved"}</span>
		</div>
	);
}

const meta = preview.meta({
	title: "Foundations/Design Tokens",
	parameters: {
		layout: "padded",
	},
});

export const Overview = meta.story({
	render: () => (
		<section className={styles.root}>
			<header className={styles.header}>
				<h1>Folio Design System</h1>
				<p>Balanced theme for Folio on web and Android.</p>
			</header>

			<section className={styles.section}>
				<h2>Colours</h2>

				<div className={styles.colourGrid}>
					{colours.map(({ name, token }) => (
						<ColourCard key={token} name={name} token={token} />
					))}
				</div>
			</section>

			<section className={styles.section}>
				<h2>Typography</h2>

				<div className={styles.typeSample}>
					<h1>The next chapter starts here.</h1>
					<p>Playfair Display - Display Typography</p>
				</div>

				<div className={styles.typeSample}>
					<p className={styles.sansSample}>A space for every story.</p>
					<p>Inter - Interface typography</p>
				</div>
			</section>

			<section className={styles.section}>
				<h2>Heading hierarchy</h2>
				<div className={styles.typeSample}>
					<h1>Heading 1</h1>
					<h2>Heading 2</h2>
					<h3>Heading 3</h3>
					<h4>Heading 4</h4>
					<h5>Heading 5</h5>
					<h6>Heading 6</h6>
					<p>Body Text</p>
				</div>
			</section>
		</section>
	),
});
