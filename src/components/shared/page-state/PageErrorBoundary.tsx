import { Component, createRef, type ReactNode } from "react";
import { Link } from "react-router";
import { ErrorState } from "./PageState";

export class PageErrorBoundary extends Component<
	{ children: ReactNode },
	{ failed: boolean }
> {
	state = { failed: false };
	private content = createRef<HTMLDivElement>();
	static getDerivedStateFromError() {
		return { failed: true };
	}
	render() {
		if (this.state.failed)
			return (
				<ErrorState
					title="This page couldn’t be displayed"
					message="Your session data is still held in this tab. Try again, or choose another page using the navigation."
					onRetry={() =>
						this.setState({ failed: false }, () =>
							this.content.current?.focus(),
						)
					}
				>
					<Link to="/library">Back to library</Link>
				</ErrorState>
			);
		return (
			<div ref={this.content} tabIndex={-1}>
				{this.props.children}
			</div>
		);
	}
}
