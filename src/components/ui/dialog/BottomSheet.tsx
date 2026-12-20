import type { ComponentProps } from "react";

import { Dialog } from "./Dialog";

export type BottomSheetProps = Omit<ComponentProps<typeof Dialog>, "placement">;

/** Responsive bottom sheet: full-width sheet on compact screens, dialog above 640px. */
export function BottomSheet(props: BottomSheetProps) {
	return <Dialog {...props} placement="sheet" />;
}
