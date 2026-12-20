import assert from "node:assert/strict";
import test from "node:test";
import {
	isbnMatch,
	scanFailure,
	scannedIsbn,
} from "../src/features/metadata/isbn-scan.ts";

test("only valid EAN-13 book codes enter the scan flow", () => {
	for (const code of ["9780306406157", "9791234567896"])
		assert.equal(scannedIsbn(" " + code + " "), code);
	for (const code of [
		"9780306406158",
		"0306406152",
		"4006381333931",
		"9790060115615",
		"https://example.org/9780306406157",
		"",
		null,
		undefined,
		9780306406157,
	])
		assert.equal(scannedIsbn(code), "");
});
test("matching rejects active and archived equivalents but permits the current book on refresh", () => {
	const book = { id: "a", isbn: "0-306-40615-2" };
	const value = "9780306406157";
	assert.deepEqual(isbnMatch(value, [book], []), { book, archived: false });
	assert.deepEqual(isbnMatch(value, [], [book]), { book, archived: true });
	assert.equal(isbnMatch(value, [book], [], "a"), undefined);
	assert.equal(isbnMatch("9780306406158", [book], []), undefined);
});
test("cancellation, denial and unavailable camera offer safe manual fallback", () => {
	assert.match(scanFailure(new Error("Cancelled")), /cancelled/);
	assert.match(scanFailure(new Error("Camera permission denied")), /settings/);
	assert.match(scanFailure("hardware error"), /manually/);
});
