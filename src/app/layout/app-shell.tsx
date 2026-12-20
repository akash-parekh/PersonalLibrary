import { Suspense, useContext, useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router";
import DesktopSidebar from "@/app/navigation/desktop-sidebar";
import { FolioBrand } from "@/app/navigation/folio-brand";
import MobileNavigation from "@/app/navigation/mobile-navigation";
import { PageErrorBoundary } from "@/components/shared/page-state/PageErrorBoundary";
import {
	ErrorState,
	LoadingState,
	OfflineNotice,
} from "@/components/shared/page-state/PageState";
import { useOnlineStatus } from "@/components/shared/page-state/use-online-status";
import { LibraryContext } from "@/features/library/library-context";
import styles from "./app-shell.module.css";

export function AppShell() {
	const { pathname } = useLocation();
	const online = useOnlineStatus();
	const library = useContext(LibraryContext);
	const sync = library?.sync;
	const main = useRef<HTMLElement>(null);
	const shell = useRef<HTMLDivElement>(null);
	const bottomNavigation = useRef<HTMLDivElement>(null);
	useEffect(() => {
		const navigation = bottomNavigation.current;
		if (!navigation) return;
		const updateHeight = () => {
			shell.current?.style.setProperty(
				"--navigation-height",
				`${navigation.getBoundingClientRect().height}px`,
			);
		};
		updateHeight();
		const observer = new ResizeObserver(updateHeight);
		observer.observe(navigation);
		return () => observer.disconnect();
	}, []);
	useEffect(() => {
		void pathname;
		main.current?.focus({ preventScroll: true });
		window.scrollTo({ top: 0, left: 0, behavior: "instant" });
	}, [pathname]);
	return (
		<div ref={shell} className={styles.shell}>
			<a href="#main-content" className={styles.skipLink}>
				Skip to content
			</a>
			<aside aria-label="Folio navigation" className={styles.sidebar}>
				<DesktopSidebar />
			</aside>

			<main ref={main} tabIndex={-1} id="main-content" className={styles.main}>
				{pathname === "/" && (
					<div className={styles.mobileBrand}>
						<FolioBrand />
					</div>
				)}
				{!online ? (
					<OfflineNotice />
				) : sync?.refreshing ? (
					<p role="status">Refreshing your collection…</p>
				) : sync?.error ? (
					<ErrorState
						title="Couldn’t refresh your collection"
						message={`Your saved books are safe. ${sync.error}`}
						onRetry={() => void library?.reloadBooks?.()}
					/>
				) : null}
				<PageErrorBoundary key={pathname}>
					<Suspense fallback={<LoadingState skeletons />}>
						<Outlet />
					</Suspense>
				</PageErrorBoundary>
			</main>

			<div ref={bottomNavigation} className={styles.bottomNavigation}>
				<MobileNavigation />
			</div>
		</div>
	);
}
