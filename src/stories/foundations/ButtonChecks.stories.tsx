import { Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import preview from "../../../.storybook/preview";

function ButtonChecks() {
	const root = useRef<HTMLDivElement>(null);
	const [loading, setLoading] = useState(false);
	const [report, setReport] = useState("");
	const [focus, setFocus] = useState("");
	useEffect(() => {
		const update = () =>
			setFocus(
				document.activeElement?.getAttribute("aria-label") ||
					document.activeElement?.textContent?.slice(0, 60) ||
					"none",
			);
		document.addEventListener("focusin", update);
		return () => document.removeEventListener("focusin", update);
	}, []);
	useEffect(() => {
		if (!loading) return;
		const timer = window.setTimeout(() => setLoading(false), 15000);
		return () => window.clearTimeout(timer);
	}, [loading]);
	const [reduced, setReduced] = useState(false);
	useEffect(() => {
		const query = matchMedia("(prefers-reduced-motion: reduce)");
		const update = () => setReduced(query.matches);
		update();
		query.addEventListener("change", update);
		return () => query.removeEventListener("change", update);
	}, []);
	function measure() {
		const buttons =
			root.current?.querySelectorAll<HTMLButtonElement>("[data-measure]") ?? [];
		setReport(
			Array.from(buttons)
				.map((button) => {
					const rect = button.getBoundingClientRect();
					const style = getComputedStyle(button);
					const spinner = button.querySelector("svg");
					return `${button.dataset.measure}: ${rect.width.toFixed(2)} × ${rect.height.toFixed(2)} CSS px; target ${rect.width >= 44 && rect.height >= 44 ? "PASS" : "FAIL"}; transition ${style.transitionDuration}; animation ${spinner ? getComputedStyle(spinner).animationName : "none"}`;
				})
				.join("\n"),
		);
	}
	return (
		<div ref={root} style={{ display: "grid", gap: 16 }}>
			<h1>Button runtime checks</h1>
			<p>Reduced motion: {reduced ? "reduce" : "no-preference"}</p>
			<div
				style={{
					display: "flex",
					flexWrap: "wrap",
					alignItems: "start",
					gap: 16,
				}}
			>
				{(
					["primary", "secondary", "outline", "ghost", "destructive"] as const
				).flatMap((variant) =>
					(["sm", "md", "lg"] as const).map((size) => (
						<Button
							key={`${variant}-${size}`}
							variant={variant}
							size={size}
							data-measure={`Button ${variant} ${size}`}
						>
							Add book
						</Button>
					)),
				)}
				{(["sm", "md", "lg"] as const).map((size) => (
					<IconButton
						key={size}
						size={size}
						icon={<Plus />}
						aria-label={`Add book ${size}`}
						data-measure={`IconButton ${size}`}
					/>
				))}
			</div>
			<div style={{ display: "flex", gap: 16 }}>
				<Button
					loading={loading}
					onClick={() => setLoading(true)}
					data-measure="Loading Button"
				>
					Save book
				</Button>
				<IconButton
					loading={loading}
					onClick={() => setLoading(true)}
					icon={<Plus />}
					aria-label="Save book icon"
					data-measure="Loading IconButton"
				/>
				<Button onClick={() => setLoading(false)}>Complete loading</Button>
			</div>
			<Button onClick={measure}>Measure targets and motion</Button>
			<p role="status">
				Loading: {String(loading)}. Recorded focus: {focus}
			</p>
			<div>
				{report.split("\n").map((line) => (
					<p key={line}>{line}</p>
				))}
			</div>
		</div>
	);
}
const meta = preview.meta({ title: "Verification/Button runtime checks" });
export const Overview = meta.story({ render: () => <ButtonChecks /> });
