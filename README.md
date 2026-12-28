# carterlavigne.dev

Personal site for Carter LaVigne.

## Layout

- `docs/` — the published site. Hand-written HTML, CSS and JavaScript with no build step, served by GitHub Pages at [carterlavigne.dev](https://carterlavigne.dev).
- `web/` — private tools built with Next.js and Supabase (job tracker, timesheet, to-do list, server status). Statically exported into `docs/apps/`. See `web/README.md`.

## Run locally

```bash
pnpm install
pnpm dev        # main site on http://localhost:3000
pnpm apps:dev   # Next.js tools on http://localhost:3200/apps/
```
