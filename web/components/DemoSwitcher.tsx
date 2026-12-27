"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Demo = { email: string; label: string; password: string };

// Admin-only shortcut into the demo accounts. The list comes from the demo_logins table, which
// row-level security returns only to a login with 'admin' access; for everyone else this is empty
// and nothing renders. Switching is a normal sign-in as that demo user, so everything shown
// afterwards is exactly what that account can see.
export function DemoSwitcher({ currentEmail }: { currentEmail?: string }) {
  const [demos, setDemos] = useState<Demo[]>([]);
  const [err, setErr] = useState("");

  useEffect(() => {
    let live = true;
    supabase.from("demo_logins").select("email,label,password").order("email")
      .then(({ data }) => { if (live) setDemos((data ?? []) as Demo[]); });
    return () => { live = false; };
  }, [currentEmail]);

  if (!demos.length) return null;

  async function go(d: Demo) {
    setErr("");
    const { error } = await supabase.auth.signInWithPassword({ email: d.email, password: d.password });
    if (error) setErr("Couldn't switch to that account. Re-run the seed script.");
  }

  return (
    <section>
      <h2>Demo accounts</h2>
      <p className="lede">Only your login sees this list. Switching signs you in as that account. Lock signs you out completely, so sign back in as yourself afterwards.</p>
      <div className="rows" style={{ marginTop: 16 }}>
        {demos.map((d) => (
          <button className="row link-row row-btn" type="button" key={d.email} onClick={() => go(d)}>
            <div className="co">{d.email}</div>
            <div className="sub">{d.label}</div>
            <div className="st"><span className="mono">Switch</span></div>
          </button>
        ))}
      </div>
      <div className="err" role="alert">{err}</div>
    </section>
  );
}
