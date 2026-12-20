import { useRef } from "react";

// Request focus before replacing a control. A callback ref also handles
// a target that is already mounted or temporarily disabled during a save.
export function useActionFocus() {
	const pending = useRef<string | null>(null);
	function requestFocus(key: string) {
		pending.current = key;
	}
	function focusTarget(key: string) {
		return (element: HTMLButtonElement | HTMLInputElement | null) => {
			if (pending.current !== key || !element || element.disabled) return;
			pending.current = null;
			element.focus();
		};
	}
	return { requestFocus, focusTarget };
}
