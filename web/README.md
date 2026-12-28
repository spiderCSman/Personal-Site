# Side apps (Next.js + Supabase)

Private tools that hang off carterlavigne.dev at `/apps/`. Nothing here is public: signed-out visitors only ever see a sign-in screen.

- `/apps/` — the menu. Shows only the tools the signed-in login is allowed to open.

- `/apps/tracker/` — a job application tracker, read from Supabase. Demo logins read plain rows of sample data. The owner's tracker is encrypted (see below).
- `/apps/timesheet/` — log hours from a phone, save to Supabase, see the weekly total. Replaces a spreadsheet.
- `/apps/todo/` — a to-do list saved to Supabase, private to each login. The browser-only version at `/projects/todo/` is a separate public demo.
- `/apps/minecraft/` — status page for a self-hosted Minecraft server. The server address is stored in Supabase, not in this code, and is only returned to logins with access.

## How it fits the static site

The main site is hand-written HTML served by GitHub Pages from `docs/`. This folder is a separate Next.js app built with `output: "export"`, so the build is plain static files copied into `docs/apps/`. There is no Next.js server. The browser talks to Supabase directly with the public anon key, and row-level security in Postgres decides what each login can reach.

## Security model

- **Who can open what** is one table, `app_access`: a row per login per app. It is edited only from the Supabase dashboard or the seed script; a login can read its own rows and cannot grant itself anything. Every data policy also checks it, so removing a row cuts off the data, not just the menu tile.
- Public sign-ups are off, so the only logins are ones you create.
- Every table has row-level security on (`supabase/schema.sql`). A signed-in user only reaches rows where `user_id = auth.uid()`. Signed-out visitors reach nothing.
- Demo tracker tables are read-only from the browser. `scripts/seed.mjs` fills them with the service-role key.
- The owner's tracker is end-to-end encrypted (`supabase/add-vault.sql`, `lib/vault.ts`). Data is locked with a public key before it is sent, and the private key is stored only after being locked with a passphrase that never leaves the browser. A remembered device keeps the opened key in the browser as a non-exportable key, so sign-in alone opens the tracker there. The daily job uses `scripts/push-tracker.mjs` with a key that can replace the locked data but not read it.
- Timesheet and to-do rows are read and written from the browser, always under the insert/update/delete policies.
- Passkeys are verified by Supabase: the device signs a one-time challenge after Face ID / Touch ID, and Supabase checks it against the public key stored when the passkey was added. No password is stored in the passkey.
- Each page has a "Row-level security check" button that runs three live queries (unfiltered select, select of other users' rows, insert as another user) and shows what the database allowed.

## Setup (one time)

1. Create a Supabase project. In Authentication > Sign In / Providers, turn off "Allow new users to sign up" so only seeded accounts exist.
2. SQL Editor: paste and run `supabase/schema.sql`, then `supabase/add-vault.sql`.
3. `cp .env.example .env.local` and fill in the project URL, anon key and service-role key.
4. `pnpm install`
5. `pnpm seed` — creates the three demo logins (large, medium and brand-new accounts) and loads their sample data. Generated passwords are appended to `.env.local`. Re-run any time to reset the demo.
6. `pnpm dev` and open http://localhost:3200/apps/tracker/

To add your own login, set `OWNER_EMAIL` (and `MINECRAFT_HOST`) in `.env.local` and run `pnpm seed`. The owner login gets every tool. The seed never loads or changes tracker rows for it.

To give someone else access, create their user in Supabase > Authentication > Users, then add rows for them in the `app_access` table.

The owner login also gets `admin` access. That is not a page: it lets the menu show a "Demo accounts" list for switching into a demo login. The demo passwords for that list live in the `demo_logins` table, readable only with `admin` access, so they are never in the site's code. Only demo accounts belong in that table.

## Publishing

`pnpm publish:docs` builds and copies the export into `../docs/apps/`. It also creates `docs/.nojekyll`, which GitHub Pages needs in order to serve Next's `_next/` folder. Nothing goes live until that folder is committed and pushed to `main`. Once it is live, add a link to `/apps/` in the homepage header; it is left out until then so the live site never has a dead link. `docs/robots.txt` already disallows `/apps/`.

## Demo data

Everything in `scripts/demo-data.mjs` is made up: every company, application, status, person and job site. None of it comes from a real job search. Each demo tracker says so on screen. Sample hours are dated back from the day the seed runs and skip weekends, Dec 24, Dec 25 and Jan 1, so reseed on the day you record.
