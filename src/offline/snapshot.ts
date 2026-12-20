import type { Goal } from "@/features/goals/goal-model";
import type { Book } from "@/features/library/book-model";
import type { Wish } from "@/features/library/library-context";

export type Snapshot = {
	books: Book[];
	goals?: Goal[];
	archived: Book[];
	wishes: Wish[];
	syncedAt: number;
};
type Entry = {
	covers?: string[];
	owner: string;
	version: 1;
	snapshot?: Snapshot;
};

// Only one account per project may hold a snapshot. Check ownership inside
// the same transaction as each write, including writes from other tabs.
const project = import.meta.env.VITE_SUPABASE_URL;
function access<T>(operation: (store: IDBObjectStore, entry?: Entry) => T) {
	return new Promise<T>((resolve, reject) => {
		const request = indexedDB.open("folio-library", 2);
		request.onupgradeneeded = () => {
			// Some v1 databases were opened before the store was initialized.
			if (!request.result.objectStoreNames.contains("projects"))
				request.result.createObjectStore("projects");
		};
		request.onerror = () => reject(request.error);
		request.onblocked = () => reject(new Error("Offline storage blocked"));
		request.onsuccess = () => {
			const db = request.result;
			try {
				const tx = db.transaction("projects", "readwrite");
				const store = tx.objectStore("projects");
				let result: T;
				const read = store.get(project);
				read.onsuccess = () => {
					try {
						result = operation(store, read.result);
					} catch {
						tx.abort();
					}
				};
				tx.oncomplete = () => resolve(result);
				tx.onabort = () => reject(tx.error);
			} catch (err) {
				reject(err);
			} finally {
				db.close();
			}
		};
	});
}

export function selectOwner(owner: string | null) {
	return access((store, entry) => {
		if (!owner || entry?.owner !== owner) store.delete(coverRange());
		if (!owner) store.delete(project);
		else if (entry?.owner !== owner || entry.version !== 1)
			store.put({ owner, version: 1 }, project);
	});
}
export function readSnapshot(owner: string) {
	return access((_, entry) => {
		if (entry?.owner !== owner || entry.version !== 1) return;
		const data = entry.snapshot;
		if (
			data &&
			Number.isFinite(data.syncedAt) &&
			Array.isArray(data.books) &&
			Array.isArray(data.archived) &&
			Array.isArray(data.wishes) &&
			(data.goals === undefined || Array.isArray(data.goals))
		)
			return data;
	});
}
export function saveSnapshot(
	owner: string,
	snapshot: Snapshot,
	baseSync?: number,
) {
	return access((store, entry) => {
		if (entry?.owner !== owner || entry.version !== 1) return false;
		// An edit only updates one book. If another tab has synced since this
		// tab loaded, fetch the whole collection before replacing the newer copy.
		if (
			baseSync !== undefined &&
			entry.snapshot &&
			entry.snapshot.syncedAt !== baseSync
		)
			return "refresh" as const;
		// A slower tab must not overwrite a newer successful sync.
		if ((entry.snapshot?.syncedAt ?? 0) > snapshot.syncedAt) return false;
		store.put({ ...entry, snapshot }, project);
		return true;
	});
}

export function clearOwner(owner: string) {
	return access((store, entry) => {
		if (entry?.owner === owner) {
			store.delete(project);
			store.delete(coverRange());
		}
	});
}

// Array keys keep image blobs separate from the frequently updated snapshot.
const coverRange = () => IDBKeyRange.bound([project], [project, []]);
export async function cachedCover(
	owner: string,
	key: string,
	download: () => Promise<Blob | null | undefined>,
) {
	const hit = await access((store, entry) =>
		entry?.owner === owner ? store.get([project, key]) : undefined,
	).catch(() => undefined);
	if (hit?.result instanceof Blob) return hit.result;
	if (!navigator.onLine) return;
	const blob = await download();
	if (
		blob &&
		blob.size > 0 &&
		blob.size <= 5 * 1024 * 1024 &&
		/^image\/(jpeg|png|webp|avif|gif)$/i.test(blob.type)
	) {
		await access((store, entry) => {
			if (entry?.owner !== owner) return;
			store.put(blob, [project, key]);
			const covers = [...(entry.covers ?? []).filter((x) => x !== key), key];
			if (covers.length > 100) store.delete([project, covers.shift()!]);
			store.put({ ...entry, covers }, project);
		}).catch(() => {});
	}
	return blob;
}
