import { AppRoutes } from "@/app/router/app-routes";
import { SnackbarProvider } from "@/components/ui/snackbar/Snackbar";
import { AuthGate } from "@/features/auth/auth-gate";
import { ConnectedLibraryProvider } from "@/features/library/connected-library-provider";

function App() {
	return (
		<AuthGate>
			<ConnectedLibraryProvider>
				<SnackbarProvider>
					<AppRoutes />
				</SnackbarProvider>
			</ConnectedLibraryProvider>
		</AuthGate>
	);
}
export default App;
