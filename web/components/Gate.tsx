"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { configured, supabase } from "@/lib/supabase";
import { addPasskey, passkeysSupported, signInWithPasskey } from "@/lib/passkey";
import { demosSetAside, endOwnerSession, exitDemo, forgetOwner } from "@/lib/owner";
import { IDLE_MINUTES, idleExpired, markActive, watchIdle } from "@/lib/idle";
import type { AppKey } from "@/lib/apps";

// Lock screen + signed-in shell shared by every page. Children only render with a Supabase session
// and, when `need` is set, only if this login has an app_access row for that app. `allowDemo` also lets
// a demo login in, so the page can show example data without granting that app's access.
export function Gate({ need, allowDemo = false, children }: { need?: AppKey; allowDemo?: boolean; children: (user: User, apps: AppKey[]) => ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined); // undefined = still checking
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [pk, setPk] = useState(false);
  const [pkAdded, setPkAdded] = useState(false);
  const [apps, setApps] = useState<AppKey[] | null>(null); // null = not loaded yet
  const [isDemo, setIsDemo] = useState(false);
  const [canExit, setCanExit] = useState(false); // the owner switched here, so there is an account to go back to

  useEffect(() => {
    setPk(passkeysSupported());
    if (!configured) { setUser(null); return; }
    let live = true;
    let stop = () => {};
    (async () => {
      const { data: s } = await supabase.auth.getSession();
      if (s.session && idleExpired()) await autoLock(); // left open past the limit: lock before showing anything
      if (!live) return;
      const { data } = supabase.auth.onAuthStateChange((event, session) => {
        if (event === "SIGNED_OUT") forgetOwner(); // also covers Lock pressed in another tab
        setUser(session?.user ?? null);
      });
      stop = () => data.subscription.unsubscribe();
    })();
    return () => { live = false; stop(); };
  }, []);

  const userId = user?.id;
  useEffect(() => (userId ? watchIdle(autoLock) : undefined), [userId]);

  useEffect(() => {
    setApps(null); setIsDemo(false); setCanExit(false);
    if (!userId) return;
    let live = true;
    // Row-level security returns only this login's rows.
    supabase.from("app_access").select("app").then(({ data }) => {
      if (!live) return;
      const rows = (data ?? []).map((r) => r.app as string);
      setIsDemo(rows.includes("demo")); // a flag row set by the seed script, not a page
      setCanExit(rows.includes("demo") && demosSetAside() !== null);
      setApps(rows as AppKey[]);
    });
    return () => { live = false; };
  }, [userId]);

  async function signIn(e: string, p: string) {
    const { error } = await supabase.auth.signInWithPassword({ email: e, password: p });
    if (error) throw error;
  }

  async function autoLock() {
    setUser(null); // hide the page first: ending the sessions can be slow when offline
    setErr(`Locked after ${IDLE_MINUTES} minutes without activity.`);
    await lock();
  }

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    setErr(""); setBusy(true); markActive();
    try { await signIn(email.trim(), password); setPassword(""); }
    catch { setErr("That email and password didn't work."); }
    finally { setBusy(false); }
  }

  async function onPasskey() {
    setErr(""); setBusy(true); markActive();
    try { await signInWithPasskey(); } // onAuthStateChange picks up the new session
    catch { setErr("That passkey didn't work. Use the password, then add a new passkey."); }
    finally { setBusy(false); }
  }

  async function onAddPasskey() {
    try { if (await addPasskey()) setPkAdded(true); }
    catch (e) { alert((e as Error)?.message || "Couldn't create the passkey on this device."); }
  }

  async function onExitDemo() {
    try { await exitDemo(); location.assign("/apps/"); }
    catch { forgetOwner(); setCanExit(false); alert("Your own sign-in has ended. Press Lock, then sign in as yourself."); }
  }

  async function lock() {
    setPkAdded(false);
    document.title = "Private"; // don't leave the app name in the tab once locked
    await endOwnerSession();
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
              {pk && <button className="btn" type="button" onClick={onPasskey} disabled={busy}>Unlock with passkey</button>}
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
            {isDemo && <span className="pill demo-pill" title="This login holds sample data only">Demo account</span>}
            <span className="mono who" title="Signed-in user">{user.email}</span>
            {need && <a className="btn" href="/apps/">Menu</a>}
            {canExit && <button className="btn" type="button" onClick={onExitDemo}>Exit demo</button>}
            {pk && <button className="btn" type="button" onClick={onAddPasskey} disabled={pkAdded}>{pkAdded ? "Passkey added" : "Add passkey"}</button>}
            <button className="btn" type="button" onClick={lock}>Lock</button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {!apps ? <p className="empty">Loading…</p>
          : need && !apps.includes(need) && !(allowDemo && isDemo) ? <><h1>Not available</h1><p className="lede">This login doesn&apos;t have access to this page.</p></>
          : children(user, apps)}
      </main>
    </>
  );
}
