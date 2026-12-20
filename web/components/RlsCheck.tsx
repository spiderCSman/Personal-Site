"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

type Result = { ok: boolean; label: string; detail: string };

// Runs three live queries against Supabase as the signed-in user and shows what the database
// allowed. Nothing here filters by user: any isolation you see is row-level security doing it.
export function RlsCheck({ table, userId, spoofRow }: { table: string; userId: string; spoofRow: Record<string, unknown> }) {
  const [results, setResults] = useState<Result[] | null>(null);
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    const out: Result[] = [];

    const all = await supabase.from(table).select("user_id");
    const rows = (all.data ?? []) as { user_id: string }[];
    const mine = rows.every((r) => r.user_id === userId);
    out.push({ ok: !all.error && mine, label: `select * from ${table}`,
      detail: all.error ? all.error.message : `No filter sent. ${rows.length} rows came back, ${mine ? "all" : "NOT all"} owned by this user.` });

    const others = await supabase.from(table).select("id", { count: "exact", head: true }).neq("user_id", userId);
    out.push({ ok: !others.error && others.count === 0, label: `select … where user_id <> me`,
      detail: others.error ? others.error.message : `Asked for everyone else's rows. Got ${others.count}.` });

    const spoof = await supabase.from(table).insert({ ...spoofRow, user_id: crypto.randomUUID() });
    out.push({ ok: !!spoof.error, label: `insert … as another user`,
      detail: spoof.error ? `Rejected by Postgres: ${spoof.error.message}` : "The insert went through. Row-level security is NOT protecting this table." });

    setResults(out); setBusy(false);
  }

  return (
    <section className="rls">
      <div className="group-h">
        <h3>Row-level security check</h3>
        <button className="btn" type="button" onClick={run} disabled={busy}>{busy ? "Running…" : results ? "Run again" : "Run check"}</button>
      </div>
      <p className="lede">Three live queries against Supabase as <span className="mono">{userId.slice(0, 8)}…</span>. The page never filters by user; the database does.</p>
      {results && (
        <div className="rows">
          {results.map((r) => (
            <div className="row" key={r.label}>
              <div className="co mono-co">{r.label}</div>
              <div className="st"><span className={`pill ${r.ok ? "t-interview" : "t-rejected"}`}>{r.ok ? "Isolated" : "Exposed"}</span></div>
              <div className="sub">{r.detail}</div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
