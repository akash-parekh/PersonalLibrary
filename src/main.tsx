import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import App from "@/App";
import { ThemeProvider } from "@/app/theme/theme-provider";
import { startOfflineShell } from "@/offline/shell";

import "./index.css";

startOfflineShell();
const rootElement = document.getElementById("root");

if (!rootElement) {
	throw new Error("Application root element not found.");
}

createRoot(rootElement).render(
	<StrictMode>
		<ThemeProvider>
			<BrowserRouter
				basename={import.meta.env.BASE_URL.replace(/\/$/, "") || "/"}
				useTransitions={false}
			>
				<App />
			</BrowserRouter>
		</ThemeProvider>
	</StrictMode>,
);
