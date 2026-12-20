# Folio — Personal Library

The main app uses Supabase Auth and private PostgreSQL book storage. Storybook
uses an isolated in-memory provider with fictional examples.

## Hosted release

The [hosted test site](https://akash-parekh.github.io/PersonalLibrary/) uses Supabase Auth with Brevo SMTP. Follow the [hosted release guide](docs/progress/HOSTED_RELEASE.md) for separate web and Android builds, authentication, deployment and release checks.

See [backup and monitoring operations](docs/progress/BACKUPS_AND_MONITORING.md) for the Mac schedule, private status log and recovery procedure.

## Run locally

1. Install dependencies with `pnpm install`.
2. Start Docker and run the local Supabase stack:
   `supabase start --exclude realtime,storage-api,imgproxy,postgres-meta,studio,edge-runtime,logflare,vector,supavisor`.
3. Copy `.env.example` to `.env.local` if needed. Set `VITE_SUPABASE_URL` and
   `VITE_SUPABASE_PUBLISHABLE_KEY` using your local `supabase status` output.
   Use only the publishable key in the browser. Never put a secret/service key in
   a `VITE_` variable.
4. Run `pnpm dev`, then create a local account or sign in. The local development
   stack does not require email confirmation. Hosted projects may require it.

Run `pnpm test:domain`, `pnpm test:backend` (local stack required), `supabase test db`,
`pnpm lint`, `pnpm typecheck`, `pnpm build` and `pnpm build-storybook` for checks.
Backend tests create disposable local users and remove them afterward.

See [backend setup](docs/BACKEND_PLAN.md) and
[integration evidence](docs/progress/SUPABASE_INTEGRATION.md).

## Offline browsing

Run `pnpm build` and `pnpm preview --host 127.0.0.1 --port 4173`. Sign in at
[the production preview](http://127.0.0.1:4173/settings) and check offline
readiness under Settings. Development and Storybook skip the service worker.
The local snapshot includes private notes. Sign out to clear it.
See [offline behavior and testing](docs/progress/OFFLINE_BROWSING.md).

## Android

Use Node 24, JDK 21 and Android SDK 37.0. Run `pnpm android:build` for the
debug APK and unsigned release bundle. See [Android setup and scanner
verification](docs/progress/ANDROID_DELIVERY.md) for local Supabase forwarding,
installation and signing requirements.

## Original Vite scaffold reference

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is enabled on this template. See [this documentation](https://react.dev/learn/react-compiler) for more information.

Note: This will impact Vite dev & build performances.
You can also try [the experimental native React Compiler support in plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md#rust-react-compiler) by using `compiler: true` in the plugin options instead of using the Babel plugin.

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
	globalIgnores(["dist"]),
	{
		files: ["**/*.{ts,tsx}"],
		extends: [
			// Other configs...

			// Remove tseslint.configs.recommended and replace with this
			tseslint.configs.recommendedTypeChecked,
			// Alternatively, use this for stricter rules
			tseslint.configs.strictTypeChecked,
			// Optionally, add this for stylistic rules
			tseslint.configs.stylisticTypeChecked,

			// Other configs...
		],
		languageOptions: {
			parserOptions: {
				project: ["./tsconfig.node.json", "./tsconfig.app.json"],
				tsconfigRootDir: import.meta.dirname,
			},
			// other options...
		},
	},
]);
```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from "eslint-plugin-react-x";
import reactDom from "eslint-plugin-react-dom";

export default defineConfig([
	globalIgnores(["dist"]),
	{
		files: ["**/*.{ts,tsx}"],
		extends: [
			// Other configs...
			// Enable lint rules for React
			reactX.configs["recommended-typescript"],
			// Enable lint rules for React DOM
			reactDom.configs.recommended,
		],
		languageOptions: {
			parserOptions: {
				project: ["./tsconfig.node.json", "./tsconfig.app.json"],
				tsconfigRootDir: import.meta.dirname,
			},
			// other options...
		},
	},
]);
```

Catalogue lookup setup and verification: [metadata lookup](docs/progress/METADATA_LOOKUP.md).
