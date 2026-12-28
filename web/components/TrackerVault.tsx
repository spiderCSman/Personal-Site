"use client";

import { useEffect, useState, type FormEvent } from "react";
import { TrackerView, type Application, type Board } from "@/components/TrackerView";
import { supabase } from "@/lib/supabase";
import { createVault, fingerprint, MIN_PASSPHRASE, openVault, suggestPassphrase, unlockData, type Locked, type PublicKey, type Wrapped } from "@/lib/vault";

type Row = { public_key: PublicKey; wrapped_key: Wrapped; data: Locked | null };
// The tracker file the daily job keeps. Only its locked form is ever stored in Supabase.
type Plain = Omit<Board, "updated_at" | "checked_note"> & { updated: string; checkedNote?: string; applications: (Omit<Application, "group_name"> & { group: string })[] };

// The owner's tracker: sign in first, then a passphrase. What is opened stays in this page's memory only,
// so Lock, the 15-minute auto-lock, a reload or closing the tab all lock it again.
export function TrackerVault() {
  const [row, setRow] = useState<Row | null | undefined>(undefined); // undefined = loading, null = not set up
  const [error, setError] = useState("");
  const [plain, setPlain] = useState<Plain | "empty" | null>(null); // null = locked

  async function load() {
    const { data, error } = await supabase.from("tracker_vault").select("public_key,wrapped_key,data").maybeSingle();
    if (error) setError(error.message); else setRow(data as Row | null);
  }
  useEffect(() => { document.title = "Job search tracker"; load(); }, []);

  if (error) return <p className="empty">Couldn&apos;t load the tracker: {error}</p>;
  if (row === undefined) return <p className="empty">Loading…</p>;
  if (row === null) return <SetUp onDone={load} />;
  if (plain === null) return <Unlock row={row} onOpen={setPlain} />;
  if (plain === "empty") return <><h1>Job search tracker</h1><p className="lede">Unlocked. Nothing has been saved yet: the daily job fills this in.</p><JobKey publicKey={row.public_key} /></>;
  const { applications, updated, checkedNote, ...rest } = plain;
  return (
    <TrackerView
      board={{ ...rest, upcoming: rest.upcoming ?? [], openings: rest.openings ?? [], contacts: rest.contacts ?? [], updated_at: updated, checked_note: checkedNote ?? null }}
      apps={applications.map(({ group, ...a }, i) => ({ ...a, id: String(a.id ?? i), group_name: group }))}
    ><JobKey publicKey={row.public_key} /></TrackerView>
  );
}

function Unlock({ row, onOpen }: { row: Row; onOpen: (p: Plain | "empty") => void }) {
  const [pass, setPass] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function submit(ev: FormEvent) {
    ev.preventDefault(); setErr(""); setBusy(true);
    let key: CryptoKey;
    try { key = await openVault(pass, row.wrapped_key); }
    catch { setErr("That passphrase didn't work."); setBusy(false); return; }
    try { onOpen(row.data ? (await unlockData(key, row.data)) as Plain : "empty"); }
    catch { setErr("The passphrase is right, but the saved data couldn't be opened."); setBusy(false); }
  }

  return (
    <form className="vault" onSubmit={submit} autoComplete="off">
      <h1>Locked</h1>
      <p className="lede">Enter your tracker passphrase. It never leaves this device.</p>
      <input type="password" value={pass} onChange={(e) => setPass(e.target.value)} aria-label="Tracker passphrase" placeholder="Passphrase" autoComplete="off" autoFocus required />
      <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? "Unlocking…" : "Unlock tracker"}</button>
      <div className="err" role="alert">{err}</div>
    </form>
  );
}

function SetUp({ onDone }: { onDone: () => Promise<void> }) {
  const [pass, setPass] = useState("");
  const [again, setAgain] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function submit(ev: FormEvent) {
    ev.preventDefault(); setErr("");
    if (pass.length < MIN_PASSPHRASE) { setErr(`Use at least ${MIN_PASSPHRASE} characters.`); return; }
    if (pass !== again) { setErr("The two passphrases don't match."); return; }
    setBusy(true);
    try {
      const vault = await createVault(pass);
      await openVault(pass, vault.wrapped_key); // prove it opens before relying on it
      const { error } = await supabase.from("tracker_vault").insert(vault);
      if (error) throw error;
      await onDone();
    } catch (e) { setErr(`Couldn't set it up: ${(e as Error)?.message ?? "unknown error"}`); setBusy(false); }
  }

  return (
    <form className="vault" onSubmit={submit} autoComplete="off">
      <h1>Set a passphrase</h1>
      <p className="lede">This locks your tracker before it is saved, so not even Supabase can read it. Save it in your password manager first: nobody can reset it.</p>
      <input type={show ? "text" : "password"} value={pass} onChange={(e) => setPass(e.target.value)} aria-label="New passphrase" placeholder={`At least ${MIN_PASSPHRASE} characters`} autoComplete="off" spellCheck={false} autoCapitalize="none" required />
      <input type={show ? "text" : "password"} value={again} onChange={(e) => setAgain(e.target.value)} aria-label="Passphrase again" placeholder="Type it again" autoComplete="off" spellCheck={false} autoCapitalize="none" required />
      <div className="vault-tools">
        <button className="btn" type="button" onClick={() => { setPass(suggestPassphrase()); setAgain(""); setShow(true); }}>Suggest a strong one</button>
        <button className="btn" type="button" aria-pressed={show} onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button>
      </div>
      <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? "Setting up…" : "Lock my tracker with this"}</button>
      <div className="err" role="alert">{err}</div>
    </form>
  );
}

// The daily job's key can replace the locked data and nothing else. Shown once; a new one cancels the old one.
function JobKey({ publicKey }: { publicKey: PublicKey }) {
  const [key, setKey] = useState("");
  const [copied, setCopied] = useState(false);
  const [err, setErr] = useState("");

  async function make() {
    if (!window.confirm("Make a new job key? Any earlier one stops working.")) return;
    setErr(""); setCopied(false);
    const { data, error } = await supabase.rpc("tracker_new_writer");
    if (error) setErr(`Couldn't make a key: ${error.message}`); else setKey(`${data}.${await fingerprint(publicKey)}`);
  }

  return (
    <section className="rls">
      <div className="group-h"><h3>Daily job key</h3><button className="btn" type="button" onClick={make}>Make a new key</button></div>
      <p className="lede">Lets the daily job save a new locked copy. It can&apos;t open or read the tracker.</p>
      {key && (
        <div className="row">
          <div className="co mono-co">Key ready. It is shown only this once.</div>
          <div className="st"><button className="btn" type="button" onClick={() => navigator.clipboard.writeText(key).then(() => setCopied(true))}>{copied ? "Copied" : "Copy key"}</button></div>
        </div>
      )}
      <div className="err" role="alert">{err}</div>
    </section>
  );
}
