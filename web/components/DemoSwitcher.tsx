"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { demosSetAside, switchToDemo, type Demo } from "@/lib/owner";

// Shortcut into the demo accounts. The list comes from the demo_logins table, which row-level
// security returns only to a login with 'admin' access. It stays visible inside a demo account only
// when the owner switched there from their own login. Switching is a normal sign-in as that demo
// user, so everything shown afterwards is exactly what that account can see.
export function DemoSwitcher({ currentEmail }: { currentEmail?: string }) {
  const [demos, setDemos] = useState<Demo[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    let live = true;
    const aside = demosSetAside();
    if (aside) { setDemos(aside); return; }
    supabase.from("demo_logins").select("email,label").order("email")
      .then(({ data }) => { if (live) setDemos((data ?? []) as Demo[]); });
    return () => { live = false; };
  }, [currentEmail]);

  if (!demos.length) return null;

  async function go(d: Demo) {
    setErr(""); setBusy(true);
    try { await switchToDemo(d.email, demos); window.scrollTo(0, 0); }
    catch { setErr("Couldn't switch to that account. Press Lock, sign in as yourself, and try again."); }
    finally { setBusy(false); }
  }

  return (
    <section>
      <h2>Demo accounts</h2>
      <p className="lede">Switch between them here. Exit demo, at the top, takes you back to your own account. Lock signs you out of everything.</p>
      <div className="rows" style={{ marginTop: 16 }}>
        {demos.map((d) => {
          const here = d.email === currentEmail;
          return (
            <button className="row link-row row-btn" type="button" key={d.email} onClick={() => go(d)} disabled={busy || here}>
              <div className="co">{d.email}</div>
              <div className="sub">{d.label}</div>
              <div className="st"><span className="mono">{here ? "Current" : "Switch"}</span></div>
            </button>
          );
        })}
      </div>
      <div className="err" role="alert">{err}</div>
    </section>
  );
}
