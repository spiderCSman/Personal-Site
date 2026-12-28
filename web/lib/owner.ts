import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

// Lets the owner move between demo accounts and back without signing in again. Before switching, the
// owner's session is set aside in sessionStorage: this tab only, gone when the tab closes, and ended
// on Lock. A demo login opened directly (password or passkey) has nothing set aside, so it can't
// reach the owner's account or the other demos.
export type Demo = { email: string; label: string };
type Aside = { access_token: string; refresh_token: string; demos: Demo[] };
const KEY = "clv.apps.owner";

function read(): Aside | null {
  try { const v = JSON.parse(sessionStorage.getItem(KEY) ?? "null"); return v?.refresh_token ? v : null; } catch { return null; }
}
const write = (a: Aside) => { try { sessionStorage.setItem(KEY, JSON.stringify(a)); } catch { /* storage blocked: Lock is the way out */ } };
export const forgetOwner = () => { try { sessionStorage.removeItem(KEY); } catch { /* nothing stored */ } };
export const demosSetAside = (): Demo[] | null => read()?.demos ?? null;

// A second client holding the owner's session in memory, so the page never flips to the owner on the way.
async function ownerClient(a: Aside): Promise<SupabaseClient> {
  const c = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "clv-owner-aside" },
  });
  const { data, error } = await c.auth.setSession(a);
  if (error || !data.session) throw error ?? new Error("owner session ended");
  // Refresh tokens work once, so keep the newest pair.
  write({ ...a, access_token: data.session.access_token, refresh_token: data.session.refresh_token });
  return c;
}

export async function switchToDemo(email: string, demos: Demo[]) {
  const before = read();
  let db: SupabaseClient = supabase;
  if (before) db = await ownerClient(before);
  const { data: row, error } = await db.from("demo_logins").select("password").eq("email", email).single();
  if (error) throw error; // only an admin login can read this table
  if (!before) {
    const { data } = await supabase.auth.getSession();
    if (data.session) write({ access_token: data.session.access_token, refresh_token: data.session.refresh_token, demos });
  }
  const res = await supabase.auth.signInWithPassword({ email, password: row.password });
  if (res.error) { if (!before) forgetOwner(); throw res.error; }
}

export async function exitDemo() {
  const a = read();
  if (!a) throw new Error("no owner session");
  const { error } = await supabase.auth.setSession(a);
  if (error) throw error;
  forgetOwner();
}

// Lock ends the set-aside session on the server too, not just in this tab.
export async function endOwnerSession() {
  const a = read();
  if (!a) return;
  try { const c = await ownerClient(a); await c.auth.signOut({ scope: "local" }); } catch { /* already ended */ }
  forgetOwner();
}
