"use client";

import { useMemo, useState, type ReactNode } from "react";

export type AppType = "applied" | "interview" | "assessment" | "hold" | "rejected" | "hired" | "unsubmitted";
export type Application = { id: string; company: string; role: string; details: string | null; status: string; type: AppType; applied: string | null; group_name: string };
export type Board = {
  title: string; blurb: string; updated_at: string; checked_note: string | null; watch: string | null;
  upcoming: { when: string; title: string; detail: string }[];
  openings: { meta: string; role: string; company: string; tag?: string; fit: string; watch: string; note: string; source: string; resume?: string }[];
  contacts: { name: string; org?: string; note: string }[];
  profile?: [string, string][];
};

const LABEL: Record<AppType, string> = { applied: "Applied", interview: "Interviewing", assessment: "Assessment", hold: "On hold", rejected: "Closed", hired: "Hired", unsubmitted: "Not submitted" };
const FILTERS = ["all", "applied", "interview", "assessment", "rejected", "unsubmitted"] as const;
const fmt = (iso: string | null) => (iso ? new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "");

function Row({ a }: { a: Application }) {
  return (
    <div className="row">
      <div className="co">{a.company}</div>
      <div className="st"><span className={`pill t-${a.type}`}>{LABEL[a.type]}</span><span className="mono">{fmt(a.applied)}</span></div>
      <div className="sub">{a.role}{a.details ? ` · ${a.details}` : ""} — {a.status}</div>
    </div>
  );
}

// The tracker's layout. It is handed its data, so demo rows and the private, encrypted tracker look the same.
export function TrackerView({ board, apps, children }: { board: Board | null; apps: Application[]; children?: ReactNode }) {
  const [tab, setTab] = useState<"overview" | "record">("overview");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [q, setQ] = useState("");

  const hits = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return apps.filter((a) =>
      (filter === "all" || a.type === filter || (filter === "assessment" && a.type === "hold") || (filter === "interview" && a.type === "hired")) &&
      (!needle || `${a.company} ${a.role} ${a.details ?? ""} ${a.status}`.toLowerCase().includes(needle)));
  }, [apps, filter, q]);

  const sub = apps.filter((a) => a.type !== "unsubmitted");
  const n = (t: AppType) => sub.filter((a) => a.type === t).length;
  const heard = sub.filter((a) => a.type !== "applied").length; // any reply beyond the confirmation
  const pct = sub.length ? `${Math.round((heard / sub.length) * 1000) / 10}%` : "–";
  const stats: [string, string | number, string?][] = [
    ["Heard back", pct, `${heard} of ${sub.length}`], ["Submitted", sub.length], ["Waiting", n("applied")],
    ["Interviewing", n("interview")], ["Assessments", n("assessment") + n("hold")], ["Closed", n("rejected")],
  ];
  const moving = sub.filter((a) => ["interview", "assessment", "hold"].includes(a.type));
  const recent = sub.filter((a) => a.type === "applied" && a.applied && (Date.now() - +new Date(a.applied)) / 864e5 <= 14);
  const groups = [...new Set(hits.map((a) => a.group_name))];

  return (
    <>
      <h1>{board?.title ?? "Job search tracker"}</h1>
      <p className="lede">{board?.blurb}</p>
      {board && <div className="mono">Updated {new Date(board.updated_at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}</div>}
      <div className="stats">
        {stats.map(([label, value, note]) => (
          <div className="stat" key={label}><b>{value}</b><span className="mono">{label}{note && <><br />{note}</>}</span></div>
        ))}
      </div>
      <div className="tabs" role="tablist">
        <button className="tab" role="tab" aria-selected={tab === "overview"} onClick={() => setTab("overview")}>Overview</button>
        <button className="tab" role="tab" aria-selected={tab === "record"} onClick={() => setTab("record")}>Full record</button>
      </div>

      {tab === "overview" ? (
        <section>
          <h2>Coming up</h2>
          {board?.upcoming.length ? (
            <div className="grid">{board.upcoming.map((u) => <div className="card" key={u.title}><div className="when">{u.when}</div><h3>{u.title}</h3><p>{u.detail}</p></div>)}</div>
          ) : <p className="empty">Nothing scheduled.</p>}
          {board?.watch && <div className="callout">{board.watch}</div>}
          <h2>Moving</h2>
          <div className="rows">{moving.length ? moving.map((a) => <Row a={a} key={a.id} />) : <p className="empty">Nothing in progress.</p>}</div>
          {!!board?.openings.length && (
            <>
              <h2>Fresh openings</h2>
              <div className="grid">
                {board.openings.map((o) => (
                  <div className="card" key={o.company + o.role}>
                    <div className="mono">{o.meta}</div>
                    <h3>{o.role} — {o.company} {o.tag && <span className="pill">{o.tag}</span>}</h3>
                    <dl><dt>Why it fits</dt><dd>{o.fit}</dd>{o.resume && <><dt>Against your resume</dt><dd>{o.resume}</dd></>}<dt>Watch for</dt><dd>{o.watch}</dd></dl>
                    <p>{o.note} <span className="mono">via {o.source}</span></p>
                  </div>
                ))}
              </div>
            </>
          )}
          <h2>Sent in the last two weeks</h2>
          <div className="rows">{recent.length ? recent.map((a) => <Row a={a} key={a.id} />) : <p className="empty">None.</p>}</div>
          {!!board?.contacts.length && (
            <>
              <h2>Recruiters and referrals</h2>
              <div className="rows">
                {board.contacts.map((c) => (
                  <div className="row" key={c.name}><div className="co">{c.name}{c.org && <> <span className="mono">{c.org}</span></>}</div><div className="sub">{c.note}</div></div>
                ))}
              </div>
            </>
          )}
          {!!board?.profile?.length && (
            <>
              <h2>Your resume in short</h2>
              <div className="card"><dl>{board.profile.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div>
            </>
          )}
        </section>
      ) : (
        <section>
          <div className="filters"><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search company, role, status…" aria-label="Search" /></div>
          <div className="filters">
            {FILTERS.map((t) => <button className="chip" key={t} aria-pressed={filter === t} onClick={() => setFilter(t)}>{t === "all" ? "All" : LABEL[t]}</button>)}
          </div>
          {groups.length ? groups.map((g) => {
            const gs = hits.filter((a) => a.group_name === g);
            return (
              <div key={g}>
                <div className="group-h"><h3>{g}</h3><span className="mono">{gs.length} {gs.length === 1 ? "entry" : "entries"}</span></div>
                <div className="rows">{gs.map((a) => <Row a={a} key={a.id} />)}</div>
              </div>
            );
          }) : <p className="empty">No matches.</p>}
        </section>
      )}

      {children}
      <footer className="mono">{board?.checked_note}</footer>
    </>
  );
}
