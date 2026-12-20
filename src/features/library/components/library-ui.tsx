import { BookOpen, Plus } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { FolioBrand } from "@/app/navigation/folio-brand";
import { supabase } from "@/backend/supabase";
import { useOnlineStatus } from "@/components/shared/page-state/use-online-status";
import { useAuth } from "@/features/auth/auth-context";
import { cachedCover } from "@/offline/snapshot";
import { providerImage } from "../../../../supabase/functions/metadata-lookup/providers";
import { type Book, progressPercent } from "../book-model";
import { useLibrary, useOptionalLibrary } from "../library-context";
import { ArchiveBookAction } from "./archive-dialog";
import styles from "./library-ui.module.css";
import { QuickLogButton } from "./quick-log-picker";
export function PageHeader({
	title,
	description,
	add = true,
	scenic = false,
}: {
	title: string;
	description?: string;
	add?: boolean;
	scenic?: boolean;
}) {
	return (
		<header className={styles.header} data-scenic={scenic || undefined}>
			{scenic && (
				<div className={styles.mobileMark}>
					<FolioBrand />
				</div>
			)}
			<div>
				<h1>{title}</h1>
				{description && <p className={styles.muted}>{description}</p>}
			</div>
			{add && (
				<Link className={styles.actionLink} to="/discover">
					{scenic && <Plus size={17} aria-hidden="true" />}Add book
				</Link>
			)}
		</header>
	);
}
export function SessionNotice() {
	const { persistent, sync, drafts } = useLibrary();
	return (
		<p
			className={styles.notice}
			data-idle={
				(persistent && !sync?.readOnly && !Object.keys(drafts).length) ||
				undefined
			}
		>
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
			data-placeholder={fallback && compact ? book.title : undefined}
			data-tone={fallback && compact ? book.title.length % 4 : undefined}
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
				<span className={styles.coverLoading}>Loading cover…</span>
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
/** One container-query grid for saved books, public works and editions. */
export function BookGrid({
	children,
	list = false,
	dense = true,
}: {
	children: ReactNode;
	list?: boolean;
	dense?: boolean;
}) {
	return (
		<div className={styles.galleryContainer}>
			<div
				className={
					list
						? styles.list
						: [styles.gallery, dense && styles.denseGallery]
								.filter(Boolean)
								.join(" ")
				}
			>
				{children}
			</div>
		</div>
	);
}

export function BookGridSkeleton() {
	return (
		<div aria-hidden="true">
			<BookGrid>
				{[0, 1, 2, 3, 4, 5].map((index) => (
					<div key={index} className={styles.skeletonCard}>
						<div className={styles.skeletonCover} />
						<div className={styles.skeletonLine} />
						<div
							className={styles.skeletonLineShort + " " + styles.skeletonLine}
						/>
					</div>
				))}
			</BookGrid>
		</div>
	);
}

export function BookFace({ book, src }: Pick<BookCoverProps, "book" | "src">) {
	return (
		<>
			<BookCover book={book} src={src} compact decorative />
			<h3>{book.title}</h3>
			{book.author && <p className={styles.muted}>{book.author}</p>}
		</>
	);
}

function ShelfStatus({ book }: { book: Book }) {
	const reading = book.reading !== "Untracked";
	const percent =
		book.reading === "Reading"
			? progressPercent(book.progress, book.progressUnit, book.totalPages)
			: null;
	const label = reading ? book.reading : book.ownership;
	return (
		<div className={styles.shelfStatus}>
			<span
				className={styles.badge}
				data-kind={reading ? "reading" : "ownership"}
				data-value={label}
			>
				{label}
				{percent !== null && " · " + percent + "%"}
			</span>
			{percent !== null && (
				<progress
					aria-label={"Reading progress for " + book.title}
					max={100}
					value={percent}
				/>
			)}
		</div>
	);
}

export function BookGallery({
	books,
	list = false,
	dense = true,
	renderWishlistAction,
}: {
	books: Book[];
	list?: boolean;
	dense?: boolean;
	renderWishlistAction?: (book: Book) => ReactNode;
}) {
	const library = useOptionalLibrary();
	return (
		<BookGrid list={list} dense={dense}>
			{books.map((book) => (
				<article key={book.id} className={styles.cardShell}>
					<Link to={`/library/${book.id}`} className={styles.card}>
						<BookFace book={book} />
						{list && <BookBadges book={book} />}
					</Link>
					<div className={styles.cardActions}>
						{!list &&
							(renderWishlistAction ? (
								<span className={styles.badge} data-priority={book.priority}>
									{book.priority} priority
								</span>
							) : (
								<ShelfStatus book={book} />
							))}
						{library && <QuickLogButton book={book} />}
						{list && library?.collection && <ArchiveBookAction book={book} />}
					</div>
					{renderWishlistAction?.(book)}
				</article>
			))}
		</BookGrid>
	);
}
