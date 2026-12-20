import { Plus } from "lucide-react";
import { useRef, useState } from "react";
import { LoadingState } from "@/components/shared/page-state/PageState";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import preview from "../../.storybook/preview";

function BrowserChecks() {
	const root = useRef<HTMLDivElement>(null);
	const [report, setReport] = useState("");
	function measure() {
		const animations = [
			...(root.current?.querySelectorAll("svg, [aria-busy] > div") ?? []),
		].map((element) => {
			const style = getComputedStyle(element);
			return `${element.tagName}: animation=${style.animationName}; duration=${style.animationDuration}`;
		});
		const buttons = [...(root.current?.querySelectorAll("button") ?? [])].map(
			(element) =>
				`Button transition=${getComputedStyle(element).transitionDuration}`,
		);
		setReport(
			[
				`Reduced motion: ${matchMedia("(prefers-reduced-motion: reduce)").matches}`,
				`Online: ${navigator.onLine}`,
				`Viewport: ${innerWidth} x ${innerHeight}; pixel ratio: ${devicePixelRatio}`,
				`Root font: ${getComputedStyle(document.documentElement).fontSize}`,
				`Horizontal overflow: ${document.documentElement.scrollWidth - document.documentElement.clientWidth}`,
				...animations,
				...buttons,
			].join("\n"),
		);
	}
	return (
		<div ref={root} style={{ display: "grid", gap: 16, minWidth: 0 }}>
			<h1>Browser environment checks</h1>
			<LoadingState label="Loading verification books…" skeletons />
			<div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
				<Button loading>Saving verification book</Button>
				<IconButton
					loading
					icon={<Plus />}
					aria-label="Saving verification icon"
				/>
				<Button onClick={measure}>Measure browser environment</Button>
			</div>
			<pre
				role="status"
				style={{
					whiteSpace: "pre-wrap",
					overflowWrap: "anywhere",
					minWidth: 0,
				}}
			>
				{report ||
					"Measure to read the real browser environment and computed animation styles."}
			</pre>
		</div>
	);
}

const meta = preview.meta({ title: "Verification/Browser environment" });
export const Overview = meta.story({ render: () => <BrowserChecks /> });
