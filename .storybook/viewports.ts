export const folioViewports = {
	androidSmall: {
		name: "Android - Small",
		styles: {
			width: "360px",
			height: "800px",
		},
		type: "mobile",
	},
	androidStandard: {
		name: "Android - Standard",
		styles: {
			width: "393px",
			height: "873px",
		},
		type: "mobile",
	},
	androidLarge: {
		name: "Android - Large",
		styles: {
			width: "412px",
			height: "915px",
		},
		type: "mobile",
	},
	tablet: {
		name: "Tablet - Portrait",
		styles: {
			width: "768px",
			height: "1024px",
		},
		type: "tablet",
	},
	belowBreakpoint: {
		name: "Breakpoint - 1023px",
		styles: {
			width: "1023px",
			height: "768px",
		},
		type: "tablet",
	},
	atBreakpoint: {
		name: "Breakpoint - 1024px",
		styles: { width: "1024px", height: "768px" },
		type: "desktop",
	},
	desktop: {
		name: "Desktop - Standard",
		styles: {
			width: "1440px",
			height: "900px",
		},
		type: "desktop",
	},
	desktopLarge: {
		name: "Desktop - Large",
		styles: {
			width: "1920px",
			height: "1080px",
		},
		type: "desktop",
	},
} as const;
