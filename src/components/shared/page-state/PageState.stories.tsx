import { useState } from "react";
import { MemoryRouter } from "react-router";
import { Button } from "@/components/ui/button";
import preview from "../../../../.storybook/preview";
import { PageErrorBoundary } from "./PageErrorBoundary";
import { ErrorState, LoadingState, OfflineNotice } from "./PageState";

const meta = preview.meta({
	title: "Shared/Page states",
	tags: ["autodocs"],
	decorators: [
		(Story) => (
			<MemoryRouter>
				<Story />
			</MemoryRouter>
		),
	],
});
export const Loading = meta.story({ render: () => <LoadingState /> });
export const LoadingGallery = meta.story({
	render: () => <LoadingState label="Loading your library…" skeletons />,
});
function RetryExample() {
	const [recovered, setRecovered] = useState(false);
	return recovered ? (
		<p role="status">Content recovered. Your session is unchanged.</p>
	) : (
		<ErrorState
			message="Your draft is still available. Please try again."
			onRetry={() => setRecovered(true)}
		/>
	);
}
export const RecoverableError = meta.story({ render: () => <RetryExample /> });
export const LongError = meta.story({
	render: () => (
		<ErrorState
			title="We couldn’t display this part of your reading room"
			message="Your books and drafts have not been cleared. Return to another page and come back when you are ready to try again."
		/>
	),
});
export const Offline = meta.story({ render: () => <OfflineNotice /> });
function ExampleContent({ fail }: { fail: boolean }) {
	if (fail) throw new Error("Intentional Storybook boundary test");
	return <p role="status">Page content is available.</p>;
}
function BoundaryExample() {
	const [fail, setFail] = useState(false);
	return (
		<>
			<div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
				<Button onClick={() => setFail(true)}>Trigger page error</Button>
				<Button variant="secondary" onClick={() => setFail(false)}>
					Restore page data
				</Button>
			</div>
			<PageErrorBoundary>
				<ExampleContent fail={fail} />
			</PageErrorBoundary>
		</>
	);
}
export const BoundaryRecovery = meta.story({
	render: () => <BoundaryExample />,
});
