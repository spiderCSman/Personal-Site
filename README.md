# carterlavigne.dev

Personal site for Carter LaVigne.

## Layout

- `docs/` — the published site. Hand-written HTML, CSS and JavaScript with no build step, served by GitHub Pages at [carterlavigne.dev](https://carterlavigne.dev).
- `docs/tracker/` — private job tracker. The data is an encrypted file that is decrypted in the browser with a passphrase or passkey.
- `web/` — private tools built with Next.js and Supabase (demo tracker, timesheet, server status). Statically exported into `docs/apps/`. See `web/README.md`.
- `tools/tracker/` — script that encrypts the tracker data before it is committed.

## Run locally

```bash
pnpm install
pnpm dev        # main site on http://localhost:3000
pnpm apps:dev   # Next.js tools on http://localhost:3200/apps/
```
