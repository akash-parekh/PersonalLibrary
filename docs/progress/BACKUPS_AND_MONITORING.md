# Folio backups and monitoring

Configured on the owner's Mac on 2026-12-19 for the hosted Folio project. Nothing is uploaded to GitHub. The backup folder and operating files have owner-only permissions.

## Schedule and limits

The per-user LaunchAgent `app.folio.personallibrary.ops` runs at login and at minutes 00 and 30 of each hour. It checks for today's archive on each run. The first successful run of each local calendar day creates a snapshot. After sleep, [launchd coalesces missed calendar runs](https://developer.apple.com/library/archive/documentation/MacOSX/Conceptual/BPSystemStartup/Chapters/ScheduledJobs.html). A shutdown, logout or extended sleep can leave gaps. The Mac cannot send alerts while it is offline, powered off or unable to access its login Keychain. This is local protection only. A lost Mac or lost encryption key can make recovery impossible. Keep an independent, protected copy of archives and separately preserve the encryption key in a secure vault.

- Files live in `~/Folio Backups/YYYY-MM-DD.folio`. Retention covers today and the previous 29 local calendar dates. Expired dated archives are pruned only after today's file decrypts and passes validation.
- The private log is `~/Library/Application Support/FolioOps/status.jsonl`. Timestamps are UTC. Counts for each provider list the previous minute and 24 hours. At 1 MiB the log rotates to `previous.jsonl`. No book titles, account identifiers, SMTP credentials or raw logs are recorded.
- A single read-only SQL snapshot captures identity mappings (user UUID and email), active and archived books, private notes, series wishes, annual goals and the private cover inventory. Each cover includes owner, path, version, media type, size, digest and bytes. The job rechecks the snapshot after downloading covers. Changed or incomplete data fails the run. The eight migration files are bundled and their versions checked against the hosted history. Reinstall after adding migrations.
- This is an application backup. It excludes passwords, tokens, sessions, drafts, external image bytes, ephemeral quota counters and service configuration. Database backups alone omit [Storage object contents](https://supabase.com/docs/guides/platform/backups). These snapshots include the private uploaded files separately. The job assembles archives in memory and suits a personal library. Reassess as storage grows.
- AES-256-GCM protects each archive. The random key is in login Keychain under service `app.folio.archive` and account equal to the project reference. The Brevo alert key is a separate item under `app.folio.brevo`. Never put these values into Git, support tickets or chat. Preserve the existing archive key when migrating to another Mac. Do not regenerate it to troubleshoot a failed restore.

## Monitoring

The job checks Pages HTML and the configured client bundle, Auth email settings, anonymous rejection by metadata lookup, database connectivity, six RLS-enabled tables and the private bucket. It reports missing references and objects unreferenced for over 24 hours. It never deletes covers. Recheck both active and archived references before manual cleanup.

An alert fires at 80% of either provider's rolling minute or day budget. The last 35 minutes of function logs are checked for any metadata 429 or 5xx, ten or more 401 responses, and a saturated 1,000-event window. The periodic anonymous access probe intentionally generates one 401. Gaps longer than the lookback can miss short incidents. Brevo sends changes to the designated recipient directly from the Mac. Unchanged incidents are suppressed. Delivery failures are logged and retried on the next run. A failed email channel cannot report its own outage by email.

## Operations

Run from the repository root with the Supabase CLI signed in, Node at `/opt/homebrew/bin/node` and the Mac login Keychain unlocked. The installer reads the ignored hosted and Brevo settings. It copies the scripts and migrations into Application Support so the scheduled job does not require access to Documents. On updates, refresh the installed files with the same command. After rotating Brevo credentials, update the local SMTP file and rerun the installer. The installer preserves the archive key.

```sh
node scripts/ops/install.mjs PROJECT_REF ALERT_EMAIL
ops="$HOME/Library/Application Support/FolioOps"
node "$ops/run.mjs" drill
node "$ops/run.mjs" check
launchctl bootstrap "gui/$(id -u)" "$HOME/Library/LaunchAgents/app.folio.personallibrary.ops.plist"
```

Bootstrap once. To stop the agent, use `launchctl bootout "gui/$(id -u)/app.folio.personallibrary.ops"`. Reload after changing its schedule. Check status with `launchctl print "gui/$(id -u)/app.folio.personallibrary.ops"` and inspect the most recent log entry. The `check` action runs normal probes without notifying or changing incident state. The `drill` action captures and verifies fresh data in memory only. The `verify` action decrypts and validates all retained files. The `test-email` action sends one labeled test.

## Restore

1. Identify a last known good archive and preserve the current environment. Run `node "$ops/run.mjs" verify`. Extract to a **new private directory** outside the checkout. The extracted data is plaintext.

   ```sh
   node "$ops/restore.mjs" "$HOME/Folio Backups/YYYY-MM-DD.folio" "$HOME/Folio restore"
   ```
2. Inspect `snapshot.json` privately. Rehearse in an isolated Supabase project. Apply the recovered migrations in order to a clean schema and recreate the account mappings using supported Auth administration. Reverify addresses and reset passwords. Preserve original UUIDs or map each old UUID to its new one consistently across records, object prefixes and cover references.
3. Upload extracted files through Storage as their respective owners using the recorded paths and content types. Restore books including archived records, wishes and goals. Normal book triggers regenerate timestamps and versions on insert. Never insert directly into Storage metadata. Verify totals, hashes, access from the owner and denial for a second account. Recovery of hosted data is a reviewed operation. The extractor never writes to the hosted database.
4. Retain the original encrypted archive. Securely dispose of temporary plaintext after verification. Run `node scripts/ops/drill.mjs` against the local development stack for a disposable restore exercise. Run `node --test scripts/ops/archive.test.mjs` for integrity, retention and alert transition tests.

## Recorded verification

The first hosted archive decrypted and extracted into a temporary private directory. All eight migration files matched. The hosted project had one identity and no saved library rows or uploads at the time. A separate local drill restored synthetic active and archived books, a wish, a goal and a private PNG. The restored bytes matched and a second account was denied. The owner confirmed the single test email reached the inbox.

The first unattended run reported a database check failure caused by tabular CLI output. Explicit JSON output resolved the issue. The next unattended run exited successfully and the relay accepted a recovery message.
