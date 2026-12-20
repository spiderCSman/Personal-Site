"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { Gate } from "@/components/Gate";
import { RlsCheck } from "@/components/RlsCheck";
import { supabase } from "@/lib/supabase";

type Entry = { id: string; work_date: string; job: string; start_time: string; end_time: string; break_min: number; notes: string | null; hours: number };

// Dates are handled as local YYYY-MM-DD strings so a late-night entry never lands on the wrong day.
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const at = (s: string) => new Date(s + "T12:00:00");
const addDays = (s: string, n: number) => { const d = at(s); d.setDate(d.getDate() + n); return iso(d); };
const mondayOf = (s: string) => addDays(s, -((at(s).getDay() + 6) % 7));
const short = (s: string) => at(s).toLocaleDateString("en-US", { month: "short", day: "numeric" });
const clock = (t: string) => { const [h, m] = t.split(":").map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")}${h < 12 ? "a" : "p"}`; };
const hrs = (n: number) => n.toFixed(2).replace(/\.?0+$/, "");
const DAY = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function Timesheet({ user }: { user: User }) {
  const today = iso(new Date());
  const [weekStart, setWeekStart] = useState(mondayOf(today));
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [jobs, setJobs] = useState<string[]>([]);
  const [form, setForm] = useState({ work_date: today, job: "", start_time: "07:00", end_time: "15:30", break_min: "30", notes: "" });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const weekEnd = addDays(weekStart, 6);

  const load = useCallback(async () => {
    // No user filter: row-level security scopes this to the signed-in user.
    const { data, error } = await supabase.from("time_entries").select("*")
      .gte("work_date", weekStart).lte("work_date", weekEnd).order("work_date").order("start_time");
    if (error) { setErr(error.message); return; }
    setEntries(((data ?? []) as Entry[]).map((e) => ({ ...e, hours: Number(e.hours) })));
  }, [weekStart, weekEnd]);

  useEffect(() => { document.title = "Timesheet"; }, []);
  useEffect(() => { setEntries(null); load(); }, [load]);
  useEffect(() => {
    supabase.from("time_entries").select("job").order("work_date", { ascending: false }).limit(200)
      .then(({ data }) => setJobs([...new Set((data ?? []).map((r) => r.job as string))]));
  }, [entries?.length]);

  async function save(ev: FormEvent) {
    ev.preventDefault();
    setErr("");
    if (form.end_time <= form.start_time) { setErr("End time has to be after the start time."); return; }
    setSaving(true);
    // user_id is not sent: the column defaults to auth.uid() and the insert policy checks it.
    const { error } = await supabase.from("time_entries").insert({
      work_date: form.work_date, job: form.job.trim(), start_time: form.start_time, end_time: form.end_time,
      break_min: Number(form.break_min) || 0, notes: form.notes.trim() || null,
    });
    setSaving(false);
    if (error) { setErr(error.code === "23514" ? "The break is longer than the shift." : error.message); return; }
    setForm((f) => ({ ...f, notes: "" }));
    if (mondayOf(form.work_date) !== weekStart) setWeekStart(mondayOf(form.work_date)); else load();
  }

  async function remove(e: Entry) {
    if (!confirm(`Delete ${hrs(e.hours)}h at ${e.job} on ${short(e.work_date)}?`)) return;
    const { error } = await supabase.from("time_entries").delete().eq("id", e.id);
    if (error) setErr(error.message); else load();
  }

  function exportCsv() {
    // Text starting with = + - @ would run as a formula when the file is opened in a spreadsheet, so neutralise it.
    const safe = (v: unknown) => { const t = String(v ?? ""); return typeof v === "string" && /^[=+\-@\t\r]/.test(t) ? `'${t}` : t; };
    const cell = (v: unknown) => `"${safe(v).replace(/"/g, '""')}"`;
    const lines = [["Date", "Job", "Start", "End", "Break (min)", "Hours", "Notes"], ...(entries ?? []).map((e) => [e.work_date, e.job, e.start_time.slice(0, 5), e.end_time.slice(0, 5), e.break_min, e.hours, e.notes]), ["", "", "", "", "Total", total, ""]];
    const url = URL.createObjectURL(new Blob([lines.map((l) => l.map(cell).join(",")).join("\n")], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: `hours-${weekStart}.csv` }).click();
    URL.revokeObjectURL(url);
  }

  const total = (entries ?? []).reduce((s, e) => s + e.hours, 0);
  const perDay = DAY.map((_, i) => (entries ?? []).filter((e) => e.work_date === addDays(weekStart, i)).reduce((s, e) => s + e.hours, 0));
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <>
      <h1>Timesheet</h1>
      <p className="lede">Hours logged from the job site, saved to Supabase, totalled for the week.</p>

      <div className="week">
        <button className="btn" onClick={() => setWeekStart(addDays(weekStart, -7))} aria-label="Previous week">←</button>
        <div className="mono">{short(weekStart)} – {short(weekEnd)}{weekStart === mondayOf(today) ? " · this week" : ""}</div>
        <button className="btn" onClick={() => setWeekStart(addDays(weekStart, 7))} aria-label="Next week">→</button>
      </div>
      <div className="total">
        <b>{hrs(total)}<small>{weekStart === mondayOf(today) ? "hours this week" : "hours that week"}</small></b>
        <button className="btn" onClick={exportCsv} disabled={!entries?.length}>Export CSV</button>
      </div>
      <div className="days">
        {DAY.map((d, i) => <div className={`day${perDay[i] ? " on" : ""}`} key={d}><span className="mono">{d}</span><b>{perDay[i] ? hrs(perDay[i]) : "–"}</b></div>)}
      </div>

      <h2>Log hours</h2>
      <form className="entry-form" onSubmit={save}>
        <label className="f-date">Date<input type="date" value={form.work_date} onChange={set("work_date")} required /></label>
        <label className="f-job">Job<input type="text" list="jobs" value={form.job} onChange={set("job")} placeholder="Job site or project" required /></label>
        <datalist id="jobs">{jobs.map((j) => <option value={j} key={j} />)}</datalist>
        <label className="f-start">Start<input type="time" value={form.start_time} onChange={set("start_time")} required /></label>
        <label className="f-end">End<input type="time" value={form.end_time} onChange={set("end_time")} required /></label>
        <label className="f-break">Break (min)<input type="number" inputMode="numeric" min="0" step="5" value={form.break_min} onChange={set("break_min")} /></label>
        <label className="f-notes">Notes<input type="text" value={form.notes} onChange={set("notes")} placeholder="Optional" /></label>
        <div className="f-save"><button className="btn btn-primary" type="submit" disabled={saving}>{saving ? "Saving…" : "Save hours"}</button><span className="err" role="alert">{err}</span></div>
      </form>

      <h2>This week&apos;s entries</h2>
      <div className="rows">
        {!entries ? <p className="empty">Loading…</p> : !entries.length ? <p className="empty">No hours logged this week.</p> : entries.map((e) => (
          <div className="row t-row" key={e.id}>
            <div className="co">{e.job}</div>
            <div className="st"><span className="hrs">{hrs(e.hours)}h</span><button className="del" onClick={() => remove(e)}>Delete</button></div>
            <div className="sub">{at(e.work_date).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} · {clock(e.start_time)}–{clock(e.end_time)}{e.break_min ? ` · ${e.break_min} min break` : ""}{e.notes ? ` — ${e.notes}` : ""}</div>
          </div>
        ))}
      </div>

      <RlsCheck table="time_entries" userId={user.id} spoofRow={{ work_date: today, job: "RLS probe", start_time: "09:00", end_time: "10:00" }} />
      <footer className="mono">Signed in as {user.email}. Each login sees only its own hours.</footer>
    </>
  );
}

export default function TimesheetPage() {
  return <Gate need="timesheet">{(user) => <Timesheet user={user} key={user.id} />}</Gate>;
}
