"use client";

import { useCallback, useEffect, useState } from "react";

// Public page, no login and no database: it asks a public status service whether the server answers.
const HOST = "cairo-prepaid.tun.ply.gg";
const API = `https://api.mcstatus.io/v2/status/java/${HOST}`;

type Status = { online: boolean; retrieved_at: number; players?: { online: number; max: number }; version?: { name_clean: string } };

const FACTS: [string, string][] = [
  ["Pack", "BETTER FANTASY, about 320 mods"],
  ["Version", "Minecraft 1.21.1 on NeoForge"],
  ["Host", "Spare Windows 10 PC (i5-6500, wired), Java 21"],
  ["Reachable through", "playit.gg tunnel, so no ports are opened on the home router and the home IP stays hidden"],
  ["Seats", "8 players"],
];

const HISTORY: [string, string][] = [
  ["Aternos", "Where the world started. The world was exported and carried over when the server moved."],
  ["Oracle Cloud", "Network, firewall rule and startup script were ready, but the ARM instance never launched: every attempt failed with \"out of host capacity.\""],
  ["Spare PC + playit.gg", "Where it runs now. The server listens only on localhost and the tunnel gives friends one hostname to join."],
];

const CHANGES = [
  "Added Chunky (world pre-generation) and Simple Backups on the server only.",
  "Added Carry On to both server and client profile.",
  "Removed Born in Chaos.",
  "Ice and Fire config: tamed dragons can't grief, wild ones can, longer breath time.",
];

export default function MinecraftPage() {
  const [status, setStatus] = useState<Status | null>(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  const check = useCallback(async () => {
    try {
      const r = await fetch(API, { cache: "no-store" });
      if (!r.ok) throw new Error(String(r.status));
      setStatus(await r.json()); setFailed(false);
    } catch { setFailed(true); }
  }, []);

  useEffect(() => {
    check();
    const t = setInterval(check, 60_000); // the status service caches for a minute
    return () => clearInterval(t);
  }, [check]);

  const label = failed ? "Unknown" : !status ? "Checking…" : status.online ? "Online" : "Offline";
  const tone = status?.online && !failed ? "t-interview" : status && !failed ? "t-rejected" : "";

  return (
    <>
      <header><div className="wrap"><a className="brand" href="/">Carter LaVigne<span>.</span></a><a className="mono" href="/apps/">apps</a></div></header>
      <main className="wrap">
        <h1>Minecraft server</h1>
        <p className="lede">A modded server for friends, self-hosted on a spare PC at home. This page checks whether it is up right now.</p>

        <div className="total">
          <b>{label}{status?.online && status.players && <small>{status.players.online} of {status.players.max} playing</small>}</b>
          <span className={`pill ${tone}`}>{failed ? "status service unreachable" : status ? `checked ${new Date(status.retrieved_at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}` : "…"}</span>
        </div>
        {status && !status.online && !failed && <p className="lede" style={{ marginTop: 10 }}>The PC is switched off when nobody is playing, so offline is the normal state.</p>}

        <div className="rows" style={{ marginTop: 24 }}>
          <div className="row">
            <div className="co mono-co">{HOST}</div>
            <div className="st"><button className="btn" onClick={() => navigator.clipboard.writeText(HOST).then(() => setCopied(true))}>{copied ? "Copied" : "Copy address"}</button></div>
            <div className="sub">Server address{status?.online && status.version ? ` · ${status.version.name_clean}` : ""}</div>
          </div>
        </div>

        <h2>Setup</h2>
        <div className="card"><dl>{FACTS.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div>

        <h2>How it got here</h2>
        <div className="rows">
          {HISTORY.map(([k, v], i) => <div className="row" key={k}><div className="co">{k}</div><div className="st"><span className="mono">0{i + 1}</span></div><div className="sub">{v}</div></div>)}
        </div>

        <h2>Changes on top of the pack</h2>
        <div className="rows">{CHANGES.map((c) => <div className="row" key={c}><div className="sub">{c}</div></div>)}</div>
        <footer className="mono">Status from mcstatus.io, refreshed every minute.</footer>
      </main>
    </>
  );
}
