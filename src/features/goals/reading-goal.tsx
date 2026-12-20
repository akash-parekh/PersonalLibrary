import { Minus, Plus } from "lucide-react";
import { type FormEvent, useEffect, useId, useState } from "react";
import { Link } from "react-router";
import { useOnlineStatus } from "@/components/shared/page-state/use-online-status";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog/ConfirmDialog";
import { Dialog } from "@/components/ui/dialog/Dialog";
import { FieldError } from "@/components/ui/field/FieldError";
import { IconButton } from "@/components/ui/icon-button";
import styles from "../library/components/library-ui.module.css";
import { useLibrary } from "../library/library-context";
import { goalProgress, localDay } from "./goal-model";

const MAX_GOAL = 2147483647;

export function ReadingGoal() {
	const [today, setToday] = useState(() => localDay());
	useEffect(() => {
		const update = () => setToday(localDay());
		const timer = setInterval(update, 60000);
		window.addEventListener("focus", update);
		return () => {
			clearInterval(timer);
			window.removeEventListener("focus", update);
		};
	}, []);
	return <AnnualGoal key={today.slice(0, 4)} today={today} />;
}

function AnnualGoal({ today }: { today: string }) {
	const { books, goals, saveGoal, saving, sync } = useLibrary();
	const online = useOnlineStatus();
	const year = Number(today.slice(0, 4));
	const target = goals?.find((goal) => goal.year === year)?.target;
	const { completed, undated } = goalProgress(books, today);
	const count = completed.length;
	const [open, setOpen] = useState(false);
	const [value, setValue] = useState(target ? String(target) : "");
	const [error, setError] = useState("");
	const [message, setMessage] = useState("");
	const [confirmRemove, setConfirmRemove] = useState(false);
	const formId = useId();
	const disabled = !online || Boolean(saving) || !saveGoal;
	const percent =
		target && target > 0
			? Math.min(100, Math.round((count / target) * 100))
			: null;

	function startEditing() {
		setValue(target ? String(target) : "");
		setError("");
		setMessage("");
		setOpen(true);
	}

	async function change(next: number | null) {
		if (!saveGoal || disabled) return;
		setError("");
		setMessage("");
		try {
			await saveGoal(year, next);
			setOpen(false);
			setConfirmRemove(false);
			setMessage(
				next === null
					? "Goal removed. Reading history is unchanged."
					: "Reading goal saved.",
			);
		} catch (caught) {
			setError(
				caught instanceof Error
					? caught.message
					: "Could not update this goal. Try again.",
			);
		}
	}

	function submit(event: FormEvent) {
		event.preventDefault();
		const trimmed = value.trim();
		if (!/^\d+$/.test(trimmed)) {
			setError("Enter a positive whole number of books.");
			return;
		}
		const next = Number(trimmed);
		if (!Number.isSafeInteger(next) || next < 1 || next > MAX_GOAL) {
			setError("Enter a positive whole number of books.");
			return;
		}
		void change(next);
	}

	function step(delta: number) {
		const current = /^\d+$/.test(value.trim()) ? Number(value) : 0;
		const base = Number.isSafeInteger(current) ? current : 0;
		const next = Math.max(1, Math.min(MAX_GOAL, base + delta));
		setValue(String(next));
		setError("");
	}

	return (
		<section
			className={styles.panel + " " + styles.goal}
			aria-labelledby="goal-heading"
		>
			<h2 id="goal-heading">{year} reading goal</h2>
			<div aria-live="polite">
				<strong>
					{count}
					{target ? " of " + target : ""}{" "}
					{(target ?? count) === 1 ? "book" : "books"} finished
				</strong>
				{target ? (
					<>
						<progress
							className={styles.goalProgress}
							aria-label={"Books completed in " + year}
							value={Math.min(count, target)}
							max={target}
						/>
						<p>
							{count >= target
								? "Goal reached!"
								: `${target - count} more to reach your goal.`}
							{percent !== null && count < target
								? ` (${percent}% of your goal)`
								: ""}
						</p>
					</>
				) : (
					<p className={styles.muted}>
						Set a target to track books finished this year.
					</p>
				)}
			</div>
			<details>
				<summary>Review progress</summary>
				<p className={styles.muted}>
					Each book marked Read with a finish date from January 1 through today
					counts once. Archived books don’t count.
				</p>
				{completed.map((b) => (
					<p key={b.id}>
						<Link to={"/library/" + b.id}>{b.title}</Link> · {b.finished}
					</p>
				))}
				{undated.length > 0 && (
					<>
						<p>Missing a finish date</p>
						{undated.map((b) => (
							<p key={b.id}>
								<Link to={"/library/" + b.id + "/edit"}>
									Add a finish date for {b.title}
								</Link>
							</p>
						))}
					</>
				)}
			</details>
			<div className={styles.actions}>
				<Button disabled={disabled} variant="secondary" onClick={startEditing}>
					{target ? "Edit goal" : "Set reading goal"}
				</Button>
			</div>
			{message && !sync?.error && <p role="status">{message}</p>}
			{open && (
				<Dialog
					open
					onClose={() => {
						if (!saving) {
							setOpen(false);
							setError("");
						}
					}}
					title={target ? "Edit reading goal" : "Set reading goal"}
					description={`Choose how many books you want to finish in ${year}.`}
					size="sm"
					dismissible={!saving}
					footer={
						<>
							<Button
								variant="secondary"
								disabled={Boolean(saving)}
								onClick={() => {
									setOpen(false);
									setError("");
								}}
							>
								Cancel
							</Button>
							<Button
								type="submit"
								form={formId}
								loading={Boolean(saving)}
								loadingText="Saving…"
								disabled={disabled}
							>
								Save goal
							</Button>
						</>
					}
				>
					{!online && (
						<p className={styles.notice}>
							You’re offline. Reconnect to change your reading goal.
						</p>
					)}
					<form
						id={formId}
						className={styles.form}
						onSubmit={submit}
						noValidate
					>
						<label className={styles.field}>
							Books to finish in {year}
							<div className={styles.goalStepper}>
								<IconButton
									variant="secondary"
									icon={<Minus aria-hidden="true" />}
									aria-label="Decrease goal"
									disabled={disabled}
									onClick={() => step(-1)}
								/>
								<input
									className={styles.control}
									type="number"
									inputMode="numeric"
									name="target"
									min={1}
									max={MAX_GOAL}
									step={1}
									required
									value={value}
									disabled={disabled}
									aria-invalid={error ? true : undefined}
									aria-describedby={error ? "goal-error" : undefined}
									onChange={(event) => {
										setValue(event.target.value);
										setError("");
									}}
								/>
								<IconButton
									variant="secondary"
									icon={<Plus aria-hidden="true" />}
									aria-label="Increase goal"
									disabled={disabled}
									onClick={() => step(1)}
								/>
							</div>
						</label>
						{error && (
							<div id="goal-error" role="alert">
								<FieldError>{error}</FieldError>
							</div>
						)}
						{target !== undefined && (
							<div className={styles.actions}>
								<Button
									variant="ghost"
									disabled={disabled}
									onClick={() => setConfirmRemove(true)}
								>
									Remove goal
								</Button>
							</div>
						)}
					</form>
				</Dialog>
			)}
			{confirmRemove && (
				<ConfirmDialog
					open
					title="Remove this year’s goal?"
					description="Your reading history and finish dates will stay unchanged."
					confirmLabel="Yes, remove goal"
					tone="danger"
					onCancel={() => setConfirmRemove(false)}
					onConfirm={() => {
						setConfirmRemove(false);
						void change(null);
					}}
				/>
			)}
		</section>
	);
}
