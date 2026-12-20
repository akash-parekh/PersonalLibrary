import type { SupabaseClient } from "@supabase/supabase-js";
import type { BookInput } from "../features/library/book-model.ts";
import type { Database } from "./database.types";

export function fileError(file: File) {
	if (
		!["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
		!file.size ||
		file.size > 5242880
	)
		return "Choose a JPEG, PNG or WebP image up to 5 MB.";
	return "";
}

export async function saveWithCover<T>(
	client: SupabaseClient<Database>,
	userId: string,
	input: BookInput,
	previous: BookInput["cover"],
	save: (ready: BookInput) => Promise<T>,
) {
	const bucket = client.storage.from("book-covers");
	let ready = input;
	let uploaded: string | undefined;
	if (input.cover?.source === "Draft") {
		const file = input.cover.file;
		const error = fileError(file);
		if (error) throw new Error(error);
		try {
			const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
			const signature = Array.from(bytes, (x) =>
				x.toString(16).padStart(2, "0"),
			).join("");
			const format = signature.startsWith("ffd8ff")
				? "image/jpeg"
				: signature.startsWith("89504e470d0a1a0a")
					? "image/png"
					: /^52494646.{8}57454250/.test(signature)
						? "image/webp"
						: null;
			if (file.type !== format) throw new Error("Invalid image type");
			const bitmap = await createImageBitmap(file);
			bitmap.close();
		} catch {
			throw new Error(
				"This cover could not be read. Choose another image or remove it.",
			);
		}
		const path =
			userId + "/" + crypto.randomUUID() + "." + file.type.split("/")[1];
		const result = await bucket.upload(path, file, {
			cacheControl: "0",
			upsert: false,
		});
		if (result.error)
			throw new Error(
				"Cover upload failed. Retry or remove the image to save without it.",
			);
		uploaded = path;
		ready = { ...input, cover: { source: "Upload", path } };
	}
	// Storage RLS also protects objects referenced by a committed book.
	const release = async (path: string) => {
		try {
			await bucket.remove([path]);
		} catch {
			/* Reconcile abandoned uploads separately. */
		}
	};
	let saved: T;
	try {
		saved = await save(ready);
	} catch (error) {
		if (uploaded) await release(uploaded);
		throw error;
	}
	if (
		previous?.source === "Upload" &&
		(ready.cover?.source !== "Upload" || previous.path !== ready.cover.path)
	)
		await release(previous.path);
	return saved;
}
