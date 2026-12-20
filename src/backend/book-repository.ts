import type { Tables, TablesInsert, TablesUpdate } from "./database.types";

export type StoredBook = Tables<"books">;
type ManagedFields = "id" | "user_id" | "created_at" | "updated_at" | "version";
export type NewBook = Omit<TablesInsert<"books">, ManagedFields>;
export type BookPatch = Omit<TablesUpdate<"books">, ManagedFields>;

export class BookRepositoryError extends Error {
	code: string;
	status: number;
	constructor(message: string, code: string, status = 0) {
		super(message);
		this.name = "BookRepositoryError";
		this.code = code;
		this.status = status;
	}
}

export function createBookRepository(options: {
	url: string;
	publishableKey: string;
	getAccessToken: () => Promise<string | null>;
}) {
	const endpoint = new URL(
		"rest/v1/books",
		`${options.url.replace(/\/$/, "")}/`,
	);
	async function request(
		query: URLSearchParams,
		method = "GET",
		body?: NewBook | BookPatch,
	): Promise<StoredBook[]> {
		// Resolve on every request, allowing Auth to refresh tokens or sign out.
		const token = await options.getAccessToken();
		if (!token)
			throw new BookRepositoryError(
				"Sign in to access your library.",
				"AUTH_REQUIRED",
			);
		const url = new URL(endpoint);
		url.search = query.toString();
		const response = await fetch(url, {
			method,
			headers: {
				apikey: options.publishableKey,
				Authorization: `Bearer ${token}`,
				"Content-Type": "application/json",
				Prefer: "return=representation",
			},
			cache: "no-store",
			signal: method === "GET" ? AbortSignal.timeout(15000) : undefined,
			body: body === undefined ? undefined : JSON.stringify(body),
		});
		if (!response.ok) {
			const error = await response.json().catch(() => null);
			throw new BookRepositoryError(
				error?.message ?? "The library request failed.",
				error?.code ?? "REQUEST_FAILED",
				response.status,
			);
		}
		return response.json();
	}
	function byVersion(id: string, version: number) {
		if (
			!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
				id,
			)
		)
			throw new BookRepositoryError("Invalid book ID.", "INVALID_ARGUMENT");
		if (!Number.isSafeInteger(version) || version < 1)
			throw new BookRepositoryError(
				"Invalid book version.",
				"INVALID_ARGUMENT",
			);
		return new URLSearchParams({ id: `eq.${id}`, version: `eq.${version}` });
	}
	function requireBook(rows: StoredBook[]) {
		if (rows.length !== 1)
			throw new BookRepositoryError(
				"This book changed or is no longer available. Reload before saving again.",
				"CONFLICT_OR_MISSING",
			);
		return rows[0];
	}
	return {
		async list({ offset = 0, limit = 100, archived = false } = {}) {
			if (
				!Number.isSafeInteger(offset) ||
				offset < 0 ||
				!Number.isSafeInteger(limit) ||
				limit < 1 ||
				limit > 100
			)
				throw new BookRepositoryError(
					"Invalid library page.",
					"INVALID_ARGUMENT",
				);
			return request(
				new URLSearchParams({
					select: "*",
					order: "created_at.desc,id.desc",
					offset: String(offset),
					limit: String(limit),
					archived_at: archived ? "not.is.null" : "is.null",
				}),
			);
		},
		async create(input: NewBook) {
			return requireBook(await request(new URLSearchParams(), "POST", input));
		},
		async update(id: string, version: number, patch: BookPatch) {
			return requireBook(await request(byVersion(id, version), "PATCH", patch));
		},
		async remove(id: string, version: number) {
			return requireBook(await request(byVersion(id, version), "DELETE"));
		},
	};
}
