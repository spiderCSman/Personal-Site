// Copies the static export (out/) into ../docs/apps so GitHub Pages serves it at /apps/.
// Run via `pnpm publish:docs`. Nothing is live until docs/apps is committed and pushed to main.
import { cpSync, existsSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const out = fileURLToPath(new URL("../out", import.meta.url));
const dest = fileURLToPath(new URL("../../docs/apps", import.meta.url));
if (!existsSync(out)) throw new Error("No out/ folder. Run `next build` first.");
rmSync(dest, { recursive: true, force: true });
cpSync(out, dest, { recursive: true });
// GitHub Pages runs Jekyll by default, which drops folders starting with "_" (Next puts its JS in _next/).
writeFileSync(fileURLToPath(new URL("../../docs/.nojekyll", import.meta.url)), "");
console.log(`Copied static export to ${dest}`);
