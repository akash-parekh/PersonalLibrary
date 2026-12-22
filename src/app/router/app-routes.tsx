import { lazy } from "react";
import { Route, Routes } from "react-router";
import { AppShell } from "@/app/layout/app-shell";
import NotFoundPage from "@/components/not-found-page";

const DiscoverPage = lazy(() => import("@/features/discover/discovery-page"));
const HomePage = lazy(() => import("@/features/home/home-page"));
const BookDetailsPage = lazy(
	() => import("@/features/library/book-details-page"),
);
const EditBookPage = lazy(() => import("@/features/library/edit-book-page"));
const LibraryPage = lazy(() => import("@/features/library/library-page"));
const Settingspage = lazy(() => import("@/features/settings/settings-page"));
const WishlistPage = lazy(() => import("@/features/wishlist/wishlist-page"));
const SeriesDetailsPage = lazy(
	() => import("@/features/wishlist/series-details-page"),
);

export function AppRoutes() {
	return (
		<Routes>
			<Route element={<AppShell />}>
				<Route index element={<HomePage />} />

				<Route path="/library">
					<Route index element={<LibraryPage />} />
					<Route path="new" element={<EditBookPage />} />

					<Route path=":bookId">
						<Route index element={<BookDetailsPage />} />
						<Route path="edit" element={<EditBookPage />} />
					</Route>
				</Route>

				<Route path="discover" element={<DiscoverPage />} />
				<Route path="wishlist">
					<Route index element={<WishlistPage />} />
					<Route path="series/:wishId" element={<SeriesDetailsPage />} />
				</Route>
				<Route path="settings" element={<Settingspage />} />

				<Route path="*" element={<NotFoundPage />} />
			</Route>
		</Routes>
	);
}
