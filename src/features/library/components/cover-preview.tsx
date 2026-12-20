import { useState } from "react";
import { Button } from "@/components/ui/button";
import { MetadataSource } from "@/features/metadata/metadata-source";
import type { BookInput } from "../book-model";
import { BookCover } from "./library-ui";
import styles from "./library-ui.module.css";

export function CoverPreview({
	book,
	compact = false,
}: {
	book: BookInput;
	compact?: boolean;
}) {
	const [attempt, retry] = useState(0);
	const cover = book.cover;
	return (
		<div className={styles.detailsCover}>
			<BookCover compact={compact} key={attempt} book={book} />
			{cover && (
				<div className={styles.coverInfo}>
					{cover.source === "Draft" ? (
						<p>Selected for upload · {cover.file.name}</p>
					) : cover.source === "Upload" ? (
						<p>Private upload</p>
					) : (
						<>
							<p>Cover from {cover.source}</p>
							<MetadataSource metadata={cover} />
						</>
					)}
					{cover.source !== "Draft" && (
						<Button variant="secondary" onClick={() => retry(attempt + 1)}>
							Reload cover
						</Button>
					)}
				</div>
			)}
		</div>
	);
}
