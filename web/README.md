# Side apps (Next.js + Supabase)

Small apps that hang off carterlavigne.dev at `/apps/`:

- `/apps/tracker/` — the job tracker UI, reading from Supabase instead of the encrypted file. Used for demo logins with made-up companies.
- `/apps/timesheet/` — log hours from a phone, save to Supabase, see the weekly total. Replaces a spreadsheet.
- `/apps/minecraft/` — public status page for a self-hosted Minecraft server. No login, no database; it asks mcstatus.io whether the server answers.

The original tracker at `docs/tracker/` is untouched and shares no code path or data with this folder.

## How it fits the static site

The main site is hand-written HTML served by GitHub Pages from `docs/`. This folder is a separate Next.js app built with `output: "export"`, so the build is plain static files copied into `docs/apps/`. There is no Next.js server. The browser talks to Supabase directly with the public anon key, and row-level security in Postgres decides what each login can reach.

## Security model

- Every table has row-level security on (`supabase/schema.sql`). A signed-in user only reaches rows where `user_id = auth.uid()`. Signed-out visitors reach nothing.
- Tracker tables are read-only from the browser. Writes come from a server-side job using the service-role key (`scripts/seed.mjs` for the demo).
- Timesheet rows are read and written from the browser, always under the insert/update/delete policies.
- Passkey unlock works the same way as the original tracker: the login secret is stored as the passkey's user handle and released only after Face ID / Touch ID, then used to sign in to Supabase.
- Each page has a "Row-level security check" button that runs three live queries (unfiltered select, select of other users' rows, insert as another user) and shows what the database allowed.

## Setup (one time)

1. Create a Supabase project. In Authentication > Sign In / Providers, turn off "Allow new users to sign up" so only seeded accounts exist.
2. SQL Editor: paste and run `supabase/schema.sql`.
3. `cp .env.example .env.local` and fill in the project URL, anon key and service-role key.
4. `pnpm install`
5. `pnpm seed` — creates the two demo logins and loads their made-up data. Generated passwords are appended to `.env.local`. Re-run any time to reset the demo.
6. `pnpm dev` and open http://localhost:3200/apps/tracker/

To use the timesheet for real hours, add your own user in Supabase > Authentication > Users and sign in with it. Your rows stay separate from the demo logins.

## Publishing

`pnpm publish:docs` builds and copies the export into `../docs/apps/`. It also creates `docs/.nojekyll`, which GitHub Pages needs in order to serve Next's `_next/` folder. Nothing goes live until that folder is committed and pushed to `main`. `docs/robots.txt` already disallows `/apps/`.

## Demo data

Everything in `scripts/demo-data.mjs` is invented: companies, people and job sites. None of it comes from the real tracker. Any resemblance to a real company is coincidental; rename anything you like before recording.
