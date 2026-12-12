import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import App from "@/App";
import { ThemeProvider } from "@/app/theme/theme-provider";

import "./index.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
	throw new Error("Application root element not found.");
}

createRoot(rootElement).render(
	<StrictMode>
		<ThemeProvider>
			<BrowserRouter>
				<App />
			</BrowserRouter>
		</ThemeProvider>
	</StrictMode>,
);
