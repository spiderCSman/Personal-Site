"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { configured, supabase } from "@/lib/supabase";
import { createPasskey, passkeysSupported, readPasskey } from "@/lib/passkey";
import type { AppKey } from "@/lib/apps";

// Lock screen + signed-in shell shared by every page. Children only render with a Supabase session
// and, when `need` is set, only if this login has an app_access row for that app.
export function Gate({ need, children }: { need?: AppKey; children: (user: User, apps: AppKey[]) => ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined); // undefined = still checking
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [pk, setPk] = useState(false);
  const [pkAdded, setPkAdded] = useState(false);
  const [apps, setApps] = useState<AppKey[] | null>(null); // null = not loaded yet
  const sessionPass = useRef<string | null>(null); // memory only, so "Add passkey" works right after a password unlock

  useEffect(() => {
    setPk(passkeysSupported());
    if (!configured) { setUser(null); return; }
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = user?.id;
  useEffect(() => {
    setApps(null);
    if (!userId) return;
    let live = true;
    // Row-level security returns only this login's rows.
    supabase.from("app_access").select("app").then(({ data }) => { if (live) setApps((data ?? []).map((r) => r.app as AppKey)); });
    return () => { live = false; };
  }, [userId]);

  async function signIn(e: string, p: string) {
    const { error } = await supabase.auth.signInWithPassword({ email: e, password: p });
    if (error) throw error;
    sessionPass.current = p;
  }

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    setErr(""); setBusy(true);
    try { await signIn(email.trim(), password); setPassword(""); }
    catch { setErr("That email and password didn't work."); }
    finally { setBusy(false); }
  }

  async function onPasskey() {
    setErr("");
    try { const c = await readPasskey(); await signIn(c.email, c.password); }
    catch (e) {
      if ((e as Error)?.name === "NotAllowedError") return; // user cancelled
      setErr("That passkey didn't work. Use the password, then add a new passkey.");
    }
  }

  async function onAddPasskey(u: User) {
    let pass = sessionPass.current;
    if (!pass) {
      pass = prompt("Enter your password once to create a passkey:");
      if (!pass) return;
      const { error } = await supabase.auth.signInWithPassword({ email: u.email!, password: pass });
      if (error) { alert("That password didn't work."); return; }
      sessionPass.current = pass;
    }
    try { await createPasskey(u.email!, pass, "carterlavigne.dev"); setPkAdded(true); }
    catch (e) { if ((e as Error)?.name !== "NotAllowedError") alert((e as Error).message || "Couldn't create the passkey on this device."); }
  }

  async function lock() {
    sessionPass.current = null; setPkAdded(false);
    document.title = "Private"; // don't leave the app name in the tab once locked
    await supabase.auth.signOut({ scope: "local" });
  }

  if (user === undefined) return null;

  if (!user) {
    return (
      <section id="lock">
        <form onSubmit={onSubmit} autoComplete="off">
          <div className="mono">carterlavigne.dev</div>
          <h1>Private page</h1>
          {configured ? (
            <>
              <p className="lede">Sign in to continue.</p>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" aria-label="Email" autoComplete="username" required />
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" aria-label="Password" autoComplete="current-password" required />
              <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? "Unlocking…" : "Unlock"}</button>
              {pk && <button className="btn" type="button" onClick={onPasskey}>Unlock with passkey</button>}
              <div className="err" role="alert">{err}</div>
            </>
          ) : (
            <p className="lede">Supabase isn&apos;t configured yet. Copy <code>web/.env.example</code> to <code>web/.env.local</code> and fill it in.</p>
          )}
        </form>
      </section>
    );
  }

  return (
    <>
      <header>
        <div className="wrap">
          <a className="brand" href="/">Carter LaVigne<span>.</span></a>
          <div className="head-actions">
            {need && <a className="mono" href="/apps/">Menu</a>}
            <span className="mono who" title="Signed-in user">{user.email}</span>
            {pk && <button className="btn" type="button" onClick={() => onAddPasskey(user)} disabled={pkAdded}>{pkAdded ? "Passkey added" : "Add passkey"}</button>}
            <button className="btn" type="button" onClick={lock}>Lock</button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {!apps ? <p className="empty">Loading…</p>
          : need && !apps.includes(need) ? <><h1>Not available</h1><p className="lede">This login doesn&apos;t have access to this page.</p></>
          : children(user, apps)}
      </main>
    </>
  );
}
