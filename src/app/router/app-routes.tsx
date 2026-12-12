import { Route, Routes } from "react-router";
import { AppShell } from "@/app/layout/app-shell";
import NotFoundPage from "@/components/not-found-page";
import DiscoverPage from "@/features/discover/discovery-page";
import HomePage from "@/features/home/home-page";
import BookDetailsPage from "@/features/library/book-details-page";
import EditBookPage from "@/features/library/edit-book-page";
import LibraryPage from "@/features/library/library-page";
import Settingspage from "@/features/settings/settings-page";
import WishlistPage from "@/features/wishlist/wishlist-page";

export function AppRoutes() {
	return (
		<Routes>
			<Route element={<AppShell />}>
				<Route index element={<HomePage />} />

				<Route path="/library">
					<Route index element={<LibraryPage />} />

					<Route path=":bookId">
						<Route index element={<BookDetailsPage />} />
						<Route path="edit" element={<EditBookPage />} />
					</Route>
				</Route>

				<Route path="discover" element={<DiscoverPage />} />
				<Route path="wishlist" element={<WishlistPage />} />
				<Route path="settings" element={<Settingspage />} />

				<Route path="*" element={<NotFoundPage />} />
			</Route>
		</Routes>
	);
}
