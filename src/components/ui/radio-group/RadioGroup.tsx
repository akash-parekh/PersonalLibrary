import { Check } from "lucide-react";
import { useId } from "react";

import styles from "./RadioGroup.module.css";

export type RadioGroupOption = {
	value: string;
	label: string;
	description?: string;
};

export type RadioGroupProps = {
	legend: string;
	name: string;
	value: string;
	options: readonly RadioGroupOption[];
	onChange: (value: string) => void;
	disabled?: boolean;
	hideLegend?: boolean;
};

export function RadioGroup({
	legend,
	name,
	value,
	options,
	onChange,
	disabled = false,
	hideLegend = false,
}: RadioGroupProps) {
	const id = useId();
	return (
		<fieldset className={styles.group} disabled={disabled}>
			<legend className={hideLegend ? styles.srOnly : styles.legend}>
				{legend}
			</legend>
			<div className={styles.options}>
				{options.map((option) => {
					const inputId = `${id}-${option.value}`;
					const checked = option.value === value;
					return (
						<label
							key={option.value}
							htmlFor={inputId}
							className={
								checked ? styles.option + " " + styles.checked : styles.option
							}
						>
							<input
								id={inputId}
								type="radio"
								name={name}
								value={option.value}
								checked={checked}
								onChange={() => onChange(option.value)}
								className={styles.input}
							/>
							<span className={styles.text}>
								<span className={styles.label}>{option.label}</span>
								{option.description && (
									<span className={styles.description}>
										{option.description}
									</span>
								)}
							</span>
							{checked && <Check className={styles.check} aria-hidden="true" />}
						</label>
					);
				})}
			</div>
		</fieldset>
	);
}
