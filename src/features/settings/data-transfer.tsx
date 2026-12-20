import { FileText } from "lucide-react";
import { useMemo, useState } from "react";
import { useOnlineStatus } from "@/components/shared/page-state/use-online-status";
import { Button } from "@/components/ui/button";
import styles from "@/features/library/components/library-ui.module.css";
import { useLibrary } from "@/features/library/library-context";
import {
	autoMapCsvColumns,
	collectionColumns,
	columnLabels,
	exportCollection,
	mapCsvTable,
	readCollection,
	readCsvTable,
	reviewCollection,
} from "@/features/library/portability";
import css from "./data-transfer.module.css";

type FileSummary = { name: string; format: "CSV" | "JSON"; rows: number };
type CsvTable = {
	name: string;
	headers: string[];
	rows: Record<string, string>[];
};
type ImportSummary = {
	total: number;
	books: number;
	archived: number;
	series: number;
};
const stages = [
	"Choose file",
	"Map columns",
	"Review",
	"Import result",
] as const;

function Stepper({ stage }: { stage: number }) {
	return (
		<ol className={css.stepper} aria-label="Import steps">
			{stages.map((label, index) => {
				const number = index + 1;
				const state =
					number < stage ? "complete" : number === stage ? "current" : "todo";
				return (
					<li
						key={label}
						className={css.step}
						data-state={state}
						aria-current={number === stage ? "step" : undefined}
					>
						<span className={css.stepNumber} aria-hidden="true">
							{number < stage ? "✓" : number}
						</span>
						<span>{label}</span>
					</li>
				);
			})}
		</ol>
	);
}

function messageFor(error: unknown, fallback: string) {
	return error instanceof Error ? error.message : fallback;
}

export function DataTransfer() {
	const { collection, books, saving } = useLibrary();
	const online = useOnlineStatus();
	const [records, setRecords] = useState<unknown[]>([]);
	const [error, setError] = useState("");
	const [message, setMessage] = useState("");
	const [busy, setBusy] = useState(false);
	const [stage, setStage] = useState(1);
	const [file, setFile] = useState<FileSummary | null>(null);
	const [csv, setCsv] = useState<CsvTable | null>(null);
	const [mapping, setMapping] = useState<Record<string, string>>({});
	const [imported, setImported] = useState<ImportSummary | null>(null);
	const review = useMemo(
		() =>
			collection && records.length
				? reviewCollection(
						records,
						[...books, ...collection.archived],
						collection.wishes,
					)
				: null,
		[records, books, collection],
	);
	if (!collection) return null;
	const disabled = !online || busy || Boolean(saving);

	function reset() {
		setRecords([]);
		setError("");
		setMessage("");
		setStage(1);
		setFile(null);
		setCsv(null);
		setMapping({});
		setImported(null);
	}
	function download(csvFile: boolean) {
		const text = exportCollection(
			books,
			collection!.archived,
			collection!.wishes,
			csvFile,
		);
		const link = document.createElement("a");
		link.href = URL.createObjectURL(
			new Blob([text], {
				type: csvFile ? "text/csv;charset=utf-8" : "application/json",
			}),
		);
		link.download = csvFile ? "folio.csv" : "folio.json";
		link.click();
		setTimeout(() => URL.revokeObjectURL(link.href), 1000);
	}
	async function choose(fileToRead: File) {
		setError("");
		setMessage("");
		setRecords([]);
		setCsv(null);
		setMapping({});
		setFile(null);
		setImported(null);
		setStage(1);
		setBusy(true);
		try {
			if (!/\.(csv|json)$/i.test(fileToRead.name))
				throw new Error("Choose a CSV or JSON file.");
			const text = await fileToRead.text();
			if (/\.csv$/i.test(fileToRead.name)) {
				const table = readCsvTable(text);
				const initial = {
					name: fileToRead.name,
					headers: table.headers,
					rows: table.rows,
				};
				const auto = autoMapCsvColumns(table.headers);
				setCsv(initial);
				setMapping(auto);
				setFile({
					name: fileToRead.name,
					format: "CSV",
					rows: table.rows.length,
				});
				try {
					const mapped = mapCsvTable(table, auto);
					setRecords(mapped);
					setStage(3);
				} catch {
					setStage(2);
				}
			} else {
				const parsed = readCollection(text, false);
				setRecords(parsed);
				setFile({
					name: fileToRead.name,
					format: "JSON",
					rows: parsed.length,
				});
				setStage(3);
			}
			setMessage(fileToRead.name);
		} catch (err) {
			setError(messageFor(err, "Unable to read the file."));
		} finally {
			setBusy(false);
		}
	}
	function reviewMapping() {
		if (!csv) return;
		setError("");
		try {
			setRecords(mapCsvTable(csv, mapping));
			setStage(3);
		} catch (err) {
			setError(messageFor(err, "Check the column mapping."));
		}
	}
	function skipDuplicates() {
		if (!review?.duplicates.length) return;
		const skip = new Set(review.duplicates.map((duplicate) => duplicate.index));
		const remaining = records.filter((_, index) => !skip.has(index));
		setError("");
		if (!remaining.length) {
			setRecords([]);
			setFile(null);
			setCsv(null);
			setMapping({});
			setStage(1);
			setMessage("All records were duplicates and were skipped.");
			return;
		}
		setRecords(remaining);
		setMessage("Duplicate records skipped.");
	}
	const fileInput = (
		<label className={styles.field}>
			Choose CSV or JSON
			<input
				className={styles.control}
				type="file"
				accept=".csv,.json"
				disabled={disabled}
				onChange={async (e) => {
					const selected = e.target.files?.[0];
					e.target.value = "";
					if (selected) await choose(selected);
				}}
			/>
		</label>
	);
	return (
		<div className={styles.section}>
			<details>
				<summary>Export collection</summary>
				<div className={styles.section}>
					<p className={styles.notice}>
						Exports include private notes in plain text. Store the file
						securely.
					</p>
					<p>
						Includes your books, {collection.archived.length} archived and{" "}
						{collection.wishes.length} series wishes. Excludes drafts, covers,
						catalogue links, goals and account details.
					</p>
					<div className={styles.actions}>
						<Button variant="secondary" onClick={() => download(true)}>
							Export CSV
						</Button>
						<Button variant="secondary" onClick={() => download(false)}>
							Export JSON
						</Button>
					</div>
				</div>
			</details>
			<details>
				<summary>Import collection</summary>
				<div className={styles.section}>
					<p>
						Import a CSV or JSON export. CSV files can map custom column names
						and review duplicate records before anything changes.
					</p>
					{!online && <p role="status">Reconnect to import your collection.</p>}
					{error && <p role="alert">{error}</p>}
					{message && <p role="status">{message}</p>}
					{file && (
						<p className={css.fileChip}>
							<FileText aria-hidden="true" />
							<span>{file.name}</span>
							<span>
								{file.format} · {file.rows}{" "}
								{file.rows === 1 ? "record" : "records"}
							</span>
						</p>
					)}
					{stage > 1 && <Stepper stage={stage} />}
					{stage === 1 && fileInput}
					{stage === 2 && csv && (
						<>
							<fieldset className={css.mapping}>
								<legend>Map CSV columns</legend>
								<p className={styles.muted}>
									Choose which Folio field each column fills. Status values use
									Folio labels such as Owned or Reading; unmapped columns are
									ignored.
								</p>
								<div className={css.mappingGrid}>
									{csv.headers.map((header) => (
										<label className={styles.field} key={header}>
											{header} column
											<select
												className={styles.control}
												value={mapping[header] ?? ""}
												disabled={disabled}
												onChange={(e) => {
													setMapping((previous) => ({
														...previous,
														[header]: e.target.value,
													}));
													setError("");
												}}
											>
												<option value="">Do not import</option>
												{collectionColumns.map((column) => (
													<option key={column} value={column}>
														{columnLabels[column] ?? column}
													</option>
												))}
											</select>
										</label>
									))}
								</div>
							</fieldset>
							<div className={styles.actions}>
								<Button disabled={disabled} onClick={reviewMapping}>
									Review mapped records
								</Button>
								<Button disabled={busy} variant="secondary" onClick={reset}>
									Cancel import
								</Button>
							</div>
						</>
					)}
					{stage === 3 && (
						<>
							{review ? (
								<>
									<div className={css.reviewHeader}>
										<h3>Review import</h3>
										<p role="status" className={styles.muted}>
											{review.rows.length} ready · {review.issues.length}{" "}
											{review.issues.length === 1 ? "error" : "errors"}.
											Existing records stay unchanged.
										</p>
									</div>
									{review.issues.length > 0 && (
										<ul className={css.issues}>
											{review.issues.map((issue) => (
												<li key={issue}>{issue}</li>
											))}
										</ul>
									)}
									{review.duplicates.length > 0 && (
										<section
											className={css.comparisons}
											aria-label="Duplicate comparison"
										>
											<h4>Duplicate comparison ({review.duplicates.length})</h4>
											<p className={styles.muted}>
												Compare incoming records with existing library entries.
												Duplicates block the whole import unless you skip them.
											</p>
											{review.duplicates.map((duplicate) => (
												<article
													className={css.comparisonCard}
													key={
														duplicate.index +
														"-" +
														duplicate.kind +
														"-" +
														duplicate.incoming.title
													}
												>
													<h5>
														Record {duplicate.index + 1}:{" "}
														{duplicate.incoming.title}
													</h5>
													<p className={styles.muted}>
														Matched on {duplicate.matches.join(", ")}.
													</p>
													<div className={css.comparisonGrid}>
														<Comparison
															label="Incoming"
															item={duplicate.incoming}
														/>
														<Comparison
															label="Existing library"
															item={duplicate.existing}
														/>
													</div>
												</article>
											))}
											<div className={styles.actions}>
												<Button
													variant="secondary"
													disabled={disabled}
													onClick={skipDuplicates}
												>
													Skip duplicate records
												</Button>
											</div>
										</section>
									)}
									{review.rows.map((row, index) => (
										<details key={String(index) + row.title}>
											<summary>
												{row.title} · {row.kind}
												{"archived_at" in row && row.archived_at
													? " · archived"
													: ""}
											</summary>
											<dl>
												{Object.entries(row)
													.filter(([, value]) => value !== null && value !== "")
													.map(([key, value]) => (
														<div key={key}>
															<dt>{key.replaceAll("_", " ")}</dt>
															<dd>{String(value)}</dd>
														</div>
													))}
											</dl>
										</details>
									))}
									<div className={styles.actions}>
										<Button
											loading={busy}
											loadingText="Importing…"
											disabled={
												disabled ||
												!review.rows.length ||
												review.issues.length > 0
											}
											onClick={async () => {
												setError("");
												setBusy(true);
												const summary = {
													total: review.rows.length,
													books: review.rows.filter((r) => r.kind === "book")
														.length,
													archived: review.rows.filter(
														(r) => "archived_at" in r && r.archived_at,
													).length,
													series: review.rows.filter((r) => r.kind === "series")
														.length,
												};
												try {
													await collection.importRows(review.rows);
													setImported(summary);
													setMessage(
														"Imported " +
															review.rows.length +
															(review.rows.length === 1
																? " record."
																: " records."),
													);
													setRecords([]);
													setFile(null);
													setCsv(null);
													setMapping({});
													setStage(4);
												} catch (err) {
													setError(
														messageFor(
															err,
															"Unable to confirm import. Reload before retrying. No partial changes were kept.",
														),
													);
												} finally {
													setBusy(false);
												}
											}}
										>
											Import reviewed records
										</Button>
										<Button disabled={busy} variant="secondary" onClick={reset}>
											Cancel import
										</Button>
										{csv && (
											<Button
												disabled={disabled}
												variant="secondary"
												onClick={() => {
													setError("");
													setStage(2);
												}}
											>
												Change column mapping
											</Button>
										)}
									</div>
									<p className={styles.muted}>
										Imports are atomic: if one record fails validation or the
										connection drops, no partial rows are kept.
									</p>
								</>
							) : (
								<>
									<p role="status">No records left to import.</p>
									<div className={styles.actions}>
										<Button disabled={busy} onClick={reset}>
											Cancel import
										</Button>
									</div>
								</>
							)}
						</>
					)}
					{stage === 4 && (
						<div className={css.result}>
							<h3>Import complete</h3>
							{imported && (
								<ul>
									<li>
										{imported.books} {imported.books === 1 ? "book" : "books"}{" "}
										added
									</li>
									{imported.archived > 0 && (
										<li>
											{imported.archived} archived{" "}
											{imported.archived === 1 ? "book" : "books"}
										</li>
									)}
									{imported.series > 0 && (
										<li>
											{imported.series} series{" "}
											{imported.series === 1 ? "wish" : "wishes"} added
										</li>
									)}
								</ul>
							)}
							<p className={styles.muted}>
								Choose another file below to import more records.
							</p>
							{fileInput}
						</div>
					)}
				</div>
			</details>
		</div>
	);
}

function Comparison({
	label,
	item,
}: {
	label: string;
	item:
		| {
				title: string;
				author?: string;
				isbn?: string;
				ownership?: string;
				reading?: string;
				priority?: string;
				notes?: string;
		  }
		| undefined;
}) {
	return (
		<div className={css.comparisonSide}>
			<h6>{label}</h6>
			{item ? (
				<dl>
					<div>
						<dt>Title</dt>
						<dd>{item.title}</dd>
					</div>
					{item.author && (
						<div>
							<dt>Author</dt>
							<dd>{item.author}</dd>
						</div>
					)}
					{item.isbn && (
						<div>
							<dt>ISBN</dt>
							<dd>{item.isbn}</dd>
						</div>
					)}
					{item.ownership && (
						<div>
							<dt>Ownership</dt>
							<dd>{item.ownership}</dd>
						</div>
					)}
					{item.reading && (
						<div>
							<dt>Reading</dt>
							<dd>{item.reading}</dd>
						</div>
					)}
					{item.priority && (
						<div>
							<dt>Priority</dt>
							<dd>{item.priority}</dd>
						</div>
					)}
					{item.notes && (
						<div>
							<dt>Notes</dt>
							<dd>{item.notes}</dd>
						</div>
					)}
				</dl>
			) : (
				<p className={styles.muted}>Another record in this file.</p>
			)}
		</div>
	);
}
