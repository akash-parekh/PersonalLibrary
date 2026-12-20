import type { MetadataAttribution } from "@/features/library/book-model";
import css from "./catalogue-search.module.css";
export function MetadataSource({
	metadata,
}: {
	metadata: Pick<MetadataAttribution, "source" | "id" | "url">;
}) {
	const url =
		metadata.source === "Google Books"
			? `https://books.google.com/books?id=${encodeURIComponent(metadata.id)}`
			: /^https:\/\/hardcover\.app\/books\/\d+\/editions$/.test(metadata.url)
				? metadata.url
				: "https://hardcover.app";
	return (
		<div>
			<a className={css.source} href={url} target="_blank" rel="noreferrer">
				View source on {metadata.source}
			</a>
			{metadata.source === "Google Books" && (
				<p>
					<a
						className={css.source}
						href="https://books.google.com"
						target="_blank"
						rel="noreferrer"
					>
						<img
							src="https://books.google.com/googlebooks/images/poweredby.png"
							alt="Powered by Google"
							width="62"
							height="30"
						/>
					</a>
				</p>
			)}
		</div>
	);
}
