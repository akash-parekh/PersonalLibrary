import {
	type ReactNode,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { fromStoredBook, toStoredBook } from "@/backend/book-mapper";
import {
	BookRepositoryError,
	createBookRepository,
} from "@/backend/book-repository";
import { saveWithCover } from "@/backend/covers";
import { supabase } from "@/backend/supabase";
import {
	ErrorState,
	LoadingState,
} from "@/components/shared/page-state/PageState";
import { useOnlineStatus } from "@/components/shared/page-state/use-online-status";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-context";
import { readSnapshot, type Snapshot, saveSnapshot } from "@/offline/snapshot";
import { type Book, type BookInput, validateBook } from "./book-model";
import { type Collection, LibraryContext, type Wish } from "./library-context";

export function ConnectedLibraryProvider({
	children,
}: {
	children: ReactNode;
}) {
	const auth = useAuth()!;
	const online = useOnlineStatus();
	const [snapshot, setSnapshot] = useState<Snapshot>({
		books: [],
		archived: [],
		wishes: [],
		syncedAt: 0,
	});
	const { books, archived, wishes, syncedAt } = snapshot;
	const latest = useRef<Snapshot | null>(null);
	const [cached, setCached] = useState(false);
	const [refreshing, setRefreshing] = useState(false);
	const [stale, setStale] = useState(true);
	const readOnly = stale || !online || refreshing;
	const needsRefresh = useRef(false);
	const [drafts, setDrafts] = useState<Record<string, BookInput>>({});
	const [loadError, setLoadError] = useState("");
	const [writeError, setWriteError] = useState("");
	const [saving, setSaving] = useState(false);
	const alive = useRef(false);
	const busy = useRef(false);
	const draftVersions = useRef<Record<string, number | undefined>>({});
	const sequence = useRef(0);
	const repository = useMemo(
		() =>
			createBookRepository({
				url: import.meta.env.VITE_SUPABASE_URL,
				publishableKey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
				getAccessToken: async () => {
					const { data, error } = await supabase!.auth.getSession();
					if (error) throw error;
					if (data.session?.user.id !== auth.userId) return null;
					return data.session.access_token;
				},
			}),
		[auth.userId],
	);
	const { expire, locked, userId } = auth;
	const publish = useCallback(
		async (data: Snapshot, baseSync?: number) => {
			latest.current = data;
			setSnapshot(data);
			setCached(false);
			const stored = await saveSnapshot(userId, data, baseSync).catch(
				() => false,
			);
			if (alive.current && latest.current === data) {
				if (stored === "refresh") needsRefresh.current = true;
				else setCached(stored);
			}
		},
		[userId],
	);

	const reload = useCallback(async () => {
		if (!alive.current || locked) return false;
		setRefreshing(true);
		const started = Date.now();
		const current = ++sequence.current;
		try {
			if (!navigator.onLine) throw new Error("Offline");
			const all: Book[] = [];
			const hidden: Book[] = [];
			const series: Wish[] = [];
			for (const archived of [false, true]) {
				for (let offset = 0; ; offset += 100) {
					const page = await repository.list({ offset, archived });
					if (!alive.current || current !== sequence.current) return false;
					(archived ? hidden : all).push(...page.map(fromStoredBook));
					if (page.length < 100) break;
				}
			}
			for (let offset = 0; ; offset += 100) {
				const { data, error, status } = await supabase!
					.from("series_wishes")
					.select("id,title,priority")
					.eq("user_id", userId)
					.order("id")
					.range(offset, offset + 99)
					.abortSignal(AbortSignal.timeout(15000));
				if (!alive.current || current !== sequence.current) return false;
				if (status === 401 || status === 403) {
					expire();
					return false;
				}
				if (error) throw error;
				series.push(...data);
				if (data.length < 100) break;
			}
			const goals = await supabase!
				.from("reading_goals")
				.select("year,target")
				.eq("user_id", userId)
				.order("year", { ascending: false })
				.abortSignal(AbortSignal.timeout(15000));
			if (!alive.current || current !== sequence.current) return false;
			if (goals.status === 401 || goals.status === 403) {
				expire();
				return false;
			}
			if (goals.error) throw goals.error;
			await publish({
				goals: goals.data,
				books: all,
				archived: hidden,
				wishes: series,
				syncedAt: started,
			});
			if (!alive.current || current !== sequence.current) return false;
			setStale(!navigator.onLine);
			setLoadError("");
			setWriteError("");
			return true;
		} catch (error) {
			if (!alive.current || current !== sequence.current) return false;
			setStale(true);
			if (
				error instanceof BookRepositoryError &&
				(error.status === 401 ||
					error.status === 403 ||
					error.code === "AUTH_REQUIRED")
			) {
				expire();
				return false;
			}
			if (!latest.current) {
				const local = await readSnapshot(userId).catch(() => undefined);
				if (!alive.current || current !== sequence.current) return false;
				if (local) {
					latest.current = local;
					setSnapshot(local);
					setCached(true);
				}
			}
			setLoadError(
				latest.current
					? navigator.onLine
						? "Sync failed. Showing your last saved collection in read-only mode. Retry when the connection is restored."
						: ""
					: "No offline copy is available for this account. Connect and try again.",
			);
			return false;
		} finally {
			if (alive.current && current === sequence.current) setRefreshing(false);
		}
	}, [repository, expire, userId, locked, publish]);
	useEffect(() => {
		alive.current = true;
		const reconnect = () => {
			if (busy.current) needsRefresh.current = true;
			else void reload();
		};
		const disconnect = () => {
			setStale(true);
			if (!latest.current) void reload();
		};
		if (!locked) {
			reconnect();
			window.addEventListener("online", reconnect);
			window.addEventListener("offline", disconnect);
		}
		return () => {
			alive.current = false;
			window.removeEventListener("online", reconnect);
			window.removeEventListener("offline", disconnect);
		};
	}, [reload, locked]);
	function finishWrite() {
		busy.current = false;
		if (!alive.current) return;
		setSaving(false);
		if (needsRefresh.current) {
			needsRefresh.current = false;
			void reload();
		}
	}
	function setDraft(key: string, draft: BookInput | undefined) {
		if (draft && !(key in draftVersions.current))
			draftVersions.current[key] = books.find(
				(book) => book.id === key,
			)?.version;
		if (!draft) delete draftVersions.current[key];
		setDrafts((previous) => {
			const next = { ...previous };
			if (draft) next[key] = draft;
			else delete next[key];
			return next;
		});
	}
	async function write(input: BookInput, id?: string, version?: number) {
		if (!alive.current || !navigator.onLine || readOnly || locked)
			throw new Error("Wait for your library to sync before saving.");
		if (busy.current) throw new Error("Wait for the current save to finish.");
		const errors = validateBook(input, books, id);
		if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
		busy.current = true;
		setSaving(true);
		setWriteError("");
		// Prevent an older reload from replacing a committed write.
		sequence.current++;
		try {
			const existing = books.find((book) => book.id === id);
			const expected = version ?? existing?.version;
			if (id && !expected) throw new Error("Reload this book before saving.");
			const stored = await saveWithCover(
				supabase!,
				auth.userId,
				input,
				existing?.cover,
				async (ready) =>
					id
						? await repository.update(id, expected!, toStoredBook(ready))
						: await repository.create(toStoredBook(ready)),
			);
			if (!alive.current)
				throw new Error("Your account changed. Reopen your library.");
			const book = fromStoredBook(stored);
			await publish(
				{
					...snapshot,
					syncedAt: Date.now(),
					books: id
						? books.map((item) => (item.id === id ? book : item))
						: [...books, book],
				},
				syncedAt,
			);
			return book;
		} catch (error) {
			if (
				alive.current &&
				error instanceof BookRepositoryError &&
				(error.status === 401 ||
					error.status === 403 ||
					error.code === "AUTH_REQUIRED")
			)
				expire();
			const message =
				error instanceof BookRepositoryError && error.code === "23505"
					? "This book is already in your library. Review the existing record."
					: error instanceof Error
						? error.message
						: "Could not save this change. Please try again.";
			if (alive.current) setWriteError(message);
			throw new Error(message, { cause: error });
		} finally {
			finishWrite();
		}
	}
	async function mutate(action: () => Promise<unknown>) {
		if (!alive.current || !navigator.onLine || locked || readOnly)
			throw new Error("Reconnect before making changes.");
		if (busy.current) throw new Error("Wait for your current save.");
		busy.current = true;
		setSaving(true);
		sequence.current++;
		try {
			await action();
			if (alive.current) await reload();
		} catch (err) {
			if (
				alive.current &&
				err instanceof BookRepositoryError &&
				(err.status === 401 || err.code === "AUTH_REQUIRED")
			)
				expire();
			throw err;
		} finally {
			finishWrite();
		}
	}
	function check({
		error,
		status,
	}: {
		error: { code: string; message: string } | null;
		status: number;
	}) {
		if (status === 401 || status === 403) {
			expire();
			throw new Error("Sign in again to retry this change.");
		}
		if (!error) return;
		if (!status || status >= 500)
			throw new Error(
				"Couldn’t confirm the change. Reload your collection before retrying.",
			);
		if (error.code === "23505")
			throw new Error("This series is already on your wishlist.");
		if (error.code === "PGRST116")
			throw new Error("This wish changed. Reload and try again.");
		throw new Error(error.message + " No records were added.");
	}
	async function saveGoal(year: number, target: number | null) {
		await mutate(async () => {
			const table = supabase!.from("reading_goals");
			const result =
				target === null
					? await table.delete().eq("user_id", userId).eq("year", year)
					: await table.upsert(
							{ year, user_id: userId, target },
							{ onConflict: "user_id,year" },
						);
			if (result.status === 401 || result.status === 403) expire();
			if (result.error)
				throw new Error(
					"Couldn’t confirm the reading goal. Refresh your collection before retrying.",
				);
		});
	}
	const collection: Collection = {
		archived,
		wishes,
		archive: (book, restore) =>
			mutate(() =>
				repository.update(book.id, book.version!, {
					archived_at: restore ? null : new Date().toISOString(),
				}),
			),
		remove: (book) => mutate(() => repository.remove(book.id, book.version!)),
		addWish: (title, priority) =>
			mutate(async () =>
				check(
					await supabase!
						.from("series_wishes")
						.insert({ title, priority, user_id: userId }),
				),
			),
		changeWish: (wish, priority) =>
			mutate(async () => {
				const table = supabase!.from("series_wishes");
				check(
					await (priority ? table.update({ priority }) : table.delete())
						.eq("user_id", userId)
						.eq("id", wish.id)
						.eq("priority", wish.priority)
						.select("id")
						.single(),
				);
			}),
		importRows: (rows) =>
			mutate(async () =>
				check(
					await supabase!.rpc("import_collection", {
						owner_id: userId,
						records: rows,
					}),
				),
			),
	};
	if (locked) return null;
	if (!syncedAt)
		return loadError ? (
			<ErrorState
				message={loadError}
				onRetry={() => {
					void reload();
				}}
			>
				<Button
					variant="secondary"
					onClick={() => {
						void auth.signOut().catch((error) => setLoadError(String(error)));
					}}
				>
					Sign out
				</Button>
			</ErrorState>
		) : (
			<LoadingState label="Loading your library…" />
		);
	return (
		<LibraryContext
			value={{
				books,
				goals: snapshot.goals,
				saveGoal,
				collection,
				drafts,
				setDraft,
				persistent: true,
				reloadBooks: reload,
				sync: {
					lastSync: syncedAt,
					refreshing,
					error: loadError,
					cached,
					readOnly,
					writing: saving,
				},
				saving: saving || readOnly,
				saveBook: async (input, id, version) =>
					(
						await write(
							input,
							id,
							(id ? draftVersions.current[id] : undefined) ?? version,
						)
					).id,
				updateBook: async (id, patch, version) => {
					const existing = books.find((book) => book.id === id);
					if (!existing) throw new Error("Book not found.");
					return write({ ...existing, ...patch }, id, version);
				},
			}}
		>
			{writeError && (
				<ErrorState title="Change wasn’t saved" message={writeError}>
					<Button
						variant="secondary"
						disabled={saving || refreshing || !online}
						onClick={() => {
							void reload();
						}}
					>
						Reload saved books
					</Button>
				</ErrorState>
			)}
			{children}
		</LibraryContext>
	);
}
