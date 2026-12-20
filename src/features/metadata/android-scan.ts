import { Capacitor } from "@capacitor/core";
import { scannedIsbn } from "./isbn-scan";

export const androidScanner =
	!import.meta.env.FOLIO_BROWSER_ONLY && Capacitor.getPlatform() === "android";
export async function scanBook() {
	if (import.meta.env.FOLIO_BROWSER_ONLY || !androidScanner)
		throw new Error("Android scanner unavailable");
	const {
		CapacitorBarcodeScanner,
		CapacitorBarcodeScannerAndroidScanningLibrary,
		CapacitorBarcodeScannerTypeHint,
		CapacitorBarcodeScannerCameraDirection,
	} = await import("@capacitor/barcode-scanner");
	const result = await CapacitorBarcodeScanner.scanBarcode({
		hint: CapacitorBarcodeScannerTypeHint.EAN_13,
		cameraDirection: CapacitorBarcodeScannerCameraDirection.BACK,
		android: {
			scanningLibrary: CapacitorBarcodeScannerAndroidScanningLibrary.ZXING,
		},
		scanInstructions: "Center the ISBN barcode on the back of the book",
		cancelButtonAccessibilityLabel: "Cancel scan",
		torchButtonOffAccessibilityLabel: "Turn flashlight on",
		torchButtonOnAccessibilityLabel: "Turn flashlight off",
	});
	return scannedIsbn(result.ScanResult);
}
