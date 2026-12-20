import { createContext, useContext } from "react";

export type SnackbarOptions = {
	message: string;
	actionLabel?: string;
	onAction?: () => void | Promise<void>;
	/** Auto-dismiss delay in milliseconds. Defaults to 9000. */
	duration?: number;
};

export type SnackbarContextValue = {
	showSnackbar: (options: SnackbarOptions) => void;
};

export const SnackbarContext = createContext<SnackbarContextValue | null>(null);

export function useSnackbar(): SnackbarContextValue {
	return (
		useContext(SnackbarContext) ?? {
			showSnackbar: () => undefined,
		}
	);
}
