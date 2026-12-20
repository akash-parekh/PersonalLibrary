import { BookOpen } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { supabase } from "@/backend/supabase";
import { useOnlineStatus } from "@/components/shared/page-state/use-online-status";
import { useAuth } from "@/features/auth/auth-context";
import { cachedCover } from "@/offline/snapshot";
import { providerImage } from "../../../../supabase/functions/metadata-lookup/providers";
import type { Book } from "../book-model";
import { useLibrary, useOptionalLibrary } from "../library-context";
import { ArchiveBookAction } from "./archive-dialog";
import styles from "./library-ui.module.css";
import { QuickLogButton } from "./quick-log-picker";
export function PageHeader({
	title,
	description,
	add = true,
}: {
	title: string;
	description?: string;
	add?: boolean;
}) {
	return (
		<header className={styles.header}>
			<div>
				<h1>{title}</h1>
				{description && <p className={styles.muted}>{description}</p>}
			</div>
			{add && (
				<Link className={styles.actionLink} to="/discover">
					Add book
				</Link>
			)}
		</header>
	);
}
export function SessionNotice() {
	const { persistent, sync } = useLibrary();
	return (
		<p className={styles.notice}>
			{sync?.readOnly
				? "Read-only · Last synced " + new Date(sync.lastSync).toLocaleString()
				: persistent
					? "Books are private. Reloading, closing this tab or signing out clears unsaved drafts."
					: "Preview only. Reloading or closing this tab clears books and drafts."}
		</p>
	);
}
export function EmptyState({
	title,
	children,
	action = true,
	actions,
}: {
	title: string;
	children: ReactNode;
	action?: boolean;
	actions?: ReactNode;
}) {
	return (
		<section className={styles.empty}>
			<BookOpen aria-hidden="true" />
			<h2>{title}</h2>
			<p className={styles.muted}>{children}</p>
			{actions ??
				(action && (
					<div className={styles.actions}>
						<Link className={styles.actionLink} to="/discover">
							Find a book
						</Link>
						<Link
							className={`${styles.actionLink} ${styles.secondaryLink}`}
							to="/library/new"
						>
							Add manually
						</Link>
					</div>
				))}
		</section>
	);
}
type BookCoverProps = {
	book: Pick<Book, "title" | "author" | "cover">;
	src?: string;
	decorative?: boolean;
	compact?: boolean;
};
function CoverContent({
	book,
	src,
	compact,
	decorative = false,
}: BookCoverProps) {
	const [failed, setFailed] = useState(false);
	const [loading, setLoading] = useState(Boolean(src));
	const fallback = !src || failed;
	return (
		<div
			className={styles.cover}
			style={compact ? { justifyContent: "center" } : undefined}
			role={decorative ? undefined : "img"}
			aria-hidden={decorative || undefined}
			aria-label={
				decorative
					? undefined
					: `${fallback ? "Cover unavailable" : "Book cover"}: ${book.title}${book.author ? ` by ${book.author}` : ""}`
			}
		>
			{fallback ? (
				<>
					<BookOpen aria-hidden="true" />
					{!compact && <span className={styles.coverTitle}>{book.title}</span>}
					{!compact && <small>Cover unavailable</small>}
				</>
			) : (
				<>
					{loading && (
						<span className={styles.coverLoading}>Loading cover…</span>
					)}
					<img
						src={src}
						referrerPolicy="no-referrer"
						loading="lazy"
						alt=""
						className={styles.coverImage}
						onLoad={() => setLoading(false)}
						onError={() => {
							setFailed(true);
							setLoading(false);
						}}
					/>
				</>
			)}
		</div>
	);
}
function LocalCover(props: BookCoverProps) {
	const owner = useAuth()?.userId;
	const cover = props.book.cover;
	const placeholder = useRef<HTMLDivElement>(null);
	const [src, setSrc] = useState<string | null>(null);
	useEffect(() => {
		let active = true;
		let url: string | undefined;
		async function load() {
			try {
				if (!cover) return;
				const remote =
					"image" in cover
						? providerImage(cover.source, cover.image, cover.id)
						: undefined;
				const download = async () => {
					if (cover.source === "Upload")
						return (
							await supabase?.storage.from("book-covers").download(cover.path)
						)?.data;
					if (remote) {
						const response = await fetch(remote, {
							credentials: "omit",
							referrerPolicy: "no-referrer",
						});
						if (response.ok) return response.blob();
					}
				};
				const key = cover.source === "Upload" ? cover.path : remote;
				const blob =
					cover.source === "Draft"
						? cover.file
						: owner && key
							? await cachedCover(owner, key, download).catch(() => null)
							: null;
				if (!active) return;
				if (blob) url = URL.createObjectURL(blob);
				setSrc(url ?? ((navigator.onLine && remote) || ""));
			} catch {
				if (active) setSrc("");
			}
		}
		// Defer private downloads for offscreen gallery cards.
		const observer =
			props.decorative &&
			placeholder.current &&
			typeof IntersectionObserver !== "undefined"
				? new IntersectionObserver(
						(entries) => {
							if (entries.some((entry) => entry.isIntersecting)) {
								observer?.disconnect();
								void load();
							}
						},
						{ rootMargin: "300px" },
					)
				: undefined;
		if (observer && placeholder.current) observer.observe(placeholder.current);
		else void load();
		return () => {
			observer?.disconnect();
			active = false;
			if (url) URL.revokeObjectURL(url);
		};
	}, [cover, props.decorative, owner]);
	if (src === null)
		return (
			<div
				ref={placeholder}
				className={styles.cover}
				aria-hidden={props.decorative}
			>
				Loading cover…
			</div>
		);
	return <CoverContent key={src} {...props} src={src} />;
}
export function BookCover(props: BookCoverProps) {
	const online = useOnlineStatus();
	const cover = props.book.cover;
	if (
		!props.src &&
		cover &&
		(cover.source === "Upload" ||
			cover.source === "Draft" ||
			"id" in props.book)
	)
		return (
			<LocalCover
				key={
					String(online) +
					(cover.source === "Upload"
						? cover.path
						: cover.source === "Draft"
							? "draft"
							: cover.image)
				}
				{...props}
			/>
		);
	const src =
		props.src ||
		(cover && "image" in cover
			? providerImage(cover.source, cover.image, cover.id)
			: undefined);
	return <CoverContent key={src ?? "missing"} {...props} src={src} />;
}
export function BookBadges({
	book,
}: {
	book: Pick<Book, "ownership" | "reading">;
}) {
	return (
		<div className={styles.badges}>
			<span
				className={styles.badge}
				data-kind="ownership"
				data-value={book.ownership}
			>
				{book.ownership}
			</span>
			<span
				className={styles.badge}
				data-kind="reading"
				data-value={book.reading}
			>
				{book.reading}
			</span>
		</div>
	);
}
export function BookGallery({
	books,
	list = false,
	dense = false,
}: {
	books: Book[];
	list?: boolean;
	dense?: boolean;
}) {
	const library = useOptionalLibrary();
	return (
		<div className={styles.galleryContainer}>
			<div
				className={
					list
						? styles.list
						: `${styles.gallery} ${dense ? styles.denseGallery : ""}`
				}
			>
				{books.map((book) => (
					<div key={book.id} className={styles.cardShell}>
						<Link to={`/library/${book.id}`} className={styles.card}>
							<BookCover book={book} compact decorative />
							<h3>{book.title}</h3>
							{book.author && <p className={styles.muted}>{book.author}</p>}
							<BookBadges book={book} />
						</Link>
						{library && (
							<div className={styles.cardActions}>
								<QuickLogButton book={book} />
								{list && library.collection && (
									<ArchiveBookAction book={book} />
								)}
							</div>
						)}
					</div>
				))}
			</div>
		</div>
	);
}

export function BookRow({
	book,
	children,
}: {
	book: Book;
	children: ReactNode;
}) {
	const library = useOptionalLibrary();
	return (
		<article className={styles.bookRow}>
			<Link to={"/library/" + book.id} className={styles.card}>
				<BookCover book={book} compact decorative />
				<div>
					<h3>{book.title}</h3>
					{book.author && <p className={styles.muted}>{book.author}</p>}
					<BookBadges book={book} />
				</div>
			</Link>
			<div className={styles.bookRowControls}>
				{library && <QuickLogButton book={book} />}
				{children}
			</div>
		</article>
	);
}
