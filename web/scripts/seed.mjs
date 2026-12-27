// Creates the three demo logins, loads their made-up data, and sets which apps each login can open.
// Re-running resets the demo accounts. It never touches the owner login's data.
// Usage: pnpm seed   (reads web/.env.local)
//
// Uses the service-role key, which bypasses row-level security, the same way the daily briefing
// job writes tracker updates. That key stays on this machine and is never shipped to the browser.
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";
import { appendFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { timeRows, users } from "./demo-data.mjs";

const env = process.env;
const url = env.NEXT_PUBLIC_SUPABASE_URL, key = env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in web/.env.local first."); process.exit(1); }
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const envFile = fileURLToPath(new URL("../.env.local", import.meta.url));
const ok = ({ error }) => { if (error) throw error; };

const demoLogins = []; // filled by ensureUser for the demo slots, saved for the admin switcher

async function ensureUser(slot, fallbackEmail) {
  const email = env[`DEMO_${slot}_EMAIL`] || fallbackEmail;
  let password = env[`DEMO_${slot}_PASSWORD`];
  if (!password) {
    password = randomBytes(15).toString("base64url"); // 20 chars; email + password must fit a 64-byte passkey handle
    appendFileSync(envFile, `\nDEMO_${slot}_PASSWORD=${password}\n`);
    console.log(`Generated a password for ${email} and saved it to web/.env.local as DEMO_${slot}_PASSWORD.`);
  }
  if (slot !== "OWNER") demoLogins.push({ email, password });
  const list = await db.auth.admin.listUsers({ perPage: 1000 }); ok(list);
  const found = list.data.users.find((u) => u.email === email);
  if (found) { ok(await db.auth.admin.updateUserById(found.id, { password })); return found.id; }
  const made = await db.auth.admin.createUser({ email, password, email_confirm: true }); ok(made);
  return made.data.user.id;
}

async function grant(user_id, apps) {
  ok(await db.from("app_access").delete().eq("user_id", user_id));
  ok(await db.from("app_access").insert(apps.map((app) => ({ user_id, app }))));
}

async function load(user_id, data) {
  for (const t of ["todos", "applications", "tracker_boards", "time_entries"]) ok(await db.from(t).delete().eq("user_id", user_id));
  ok(await db.from("tracker_boards").insert({ user_id, ...data.board, updated_at: new Date().toISOString() }));
  ok(await db.from("applications").insert(data.applications.map((a) => ({ user_id, ...a }))));
  if (data.time.length) ok(await db.from("time_entries").insert(timeRows(data.time).map((r) => ({ user_id, ...r }))));
  if (data.todos.length) ok(await db.from("todos").insert(data.todos.map(([text, done], i) => ({ user_id, text, done, position: i }))));
}

const a = await ensureUser("A", "alex@carterlavigne.dev");
const b = await ensureUser("B", "sam@carterlavigne.dev");
const c = await ensureUser("C", "jordan@carterlavigne.dev");
await load(a, users.a);
await load(b, users.b);
await load(c, users.c);
// Saved so an admin login can switch into a demo account from the menu (see supabase/schema.sql).
const sizes = [users.a, users.b, users.c].map((u) => `${u.applications.length} applications, ${u.time.length} hours entries`);
ok(await db.from("demo_logins").delete().neq("email", ""));
ok(await db.from("demo_logins").insert(demoLogins.map((d, i) => ({ ...d, label: sizes[i] }))));

// 'demo' is not a page: it makes every page label the login "Demo account".
// Demo logins exist for recording: made-up tracker, timesheet and to-do data, nothing else.
await grant(a, ["tracker", "timesheet", "todo", "demo"]);
await grant(b, ["tracker", "timesheet", "todo", "demo"]);
await grant(c, ["tracker", "timesheet", "todo", "demo"]);

// Owner login (optional): every tool. The seed loads no tracker rows for it, so its tracker opens
// empty; the real tracker stays at /tracker/ with its own passphrase and is never in Supabase.
if (env.OWNER_EMAIL) {
  // 'admin' is not a page: it lets this login read demo_logins and switch into a demo account.
  await grant(await ensureUser("OWNER", env.OWNER_EMAIL), ["tracker", "timesheet", "minecraft", "todo", "admin"]);
  console.log(`Owner login ${env.OWNER_EMAIL} can open: tracker, timesheet, minecraft, to-do list, and can switch into the demo accounts.`);
}
if (env.MINECRAFT_HOST) ok(await db.from("minecraft_server").upsert({ id: true, host: env.MINECRAFT_HOST }));
console.log(`Seeded applications: ${users.a.applications.length} for user A, ${users.b.applications.length} for user B, ${users.c.applications.length} for user C.`);
