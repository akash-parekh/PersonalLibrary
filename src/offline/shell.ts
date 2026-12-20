import { Capacitor } from "@capacitor/core";
export let shellReady = Promise.resolve(false);

// Only the production entry point registers a worker. Storybook and HMR stay live.
export function startOfflineShell() {
	if (Capacitor.isNativePlatform()) {
		shellReady = Promise.resolve(true);
		return;
	}
	if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
	shellReady = navigator.serviceWorker
		.register(import.meta.env.BASE_URL + "sw.js")
		.then(() => navigator.serviceWorker.ready)
		.then(() => true)
		.catch(() => false);
}
