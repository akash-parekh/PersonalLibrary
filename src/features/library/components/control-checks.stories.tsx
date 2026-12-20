import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import preview from "../../../../.storybook/preview";
import styles from "./library-ui.module.css";

function NativeControls() {
	const id = useId();
	const submit = useRef<HTMLButtonElement>(null);
	const [title, setTitle] = useState("");
	const [error, setError] = useState(false);
	const [result, setResult] = useState("");
	return (
		<form
			className={styles.panel}
			noValidate
			onSubmit={(event) => {
				event.preventDefault();
				setError(!title.trim());
				setResult(
					title.trim()
						? `Submitted: ${new FormData(event.currentTarget).get("title")}`
						: "Title is required.",
				);
			}}
		>
			<h1>Native control and button integration</h1>
			<div className={styles.field}>
				<label htmlFor={`${id}-title`}>Example title (required)</label>
				<input
					id={`${id}-title`}
					name="title"
					className={styles.control}
					required
					value={title}
					onChange={(event) => setTitle(event.target.value)}
					aria-invalid={error || undefined}
					aria-describedby={`${id}-help${error ? ` ${id}-error` : ""}`}
				/>
				<p id={`${id}-help`}>A fictional title used only in this story.</p>
				{error && <p id={`${id}-error`}>Title is required.</p>}
			</div>
			<label className={styles.field}>
				Read-only value
				<input className={styles.control} value="Known metadata" readOnly />
			</label>
			<label className={styles.field}>
				Disabled value
				<input
					className={styles.control}
					value="Unavailable offline"
					disabled
				/>
			</label>
			<label className={styles.field}>
				Example notes
				<textarea name="notes" className={styles.control} rows={3} />
			</label>
			<label className={styles.field}>
				Example status
				<select name="status" className={styles.control}>
					<option>Untracked</option>
					<option>Reading</option>
					<option>Read</option>
				</select>
			</label>
			<div className={styles.actions}>
				<Button ref={submit} type="submit" name="action" value="save">
					Submit example
				</Button>
				<Button
					variant="secondary"
					onClick={() => {
						submit.current?.focus();
						setResult("Submit button focused through its native ref.");
					}}
				>
					Focus submit through ref
				</Button>
			</div>
			<p role="status">{result || "No submission yet."}</p>
		</form>
	);
}
const meta = preview.meta({ title: "Verification/Native controls" });
export const Overview = meta.story({ render: () => <NativeControls /> });
