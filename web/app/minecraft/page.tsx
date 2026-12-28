"use client";

import { useCallback, useEffect, useState } from "react";
import { Gate } from "@/components/Gate";
import { supabase } from "@/lib/supabase";

// Private page. The server address is not in this bundle: it is read from Supabase after sign-in,
// and row-level security only returns it to logins with "minecraft" access.
const statusUrl = (host: string) => `https://api.mcstatus.io/v2/status/java/${host}`;

// Field names match mcstatus.io's v2 Java status response (see the node-mcstatus types).
type Status = {
  online: boolean;
  retrieved_at: number;
  players?: { online: number; max: number; list?: { uuid: string; name_clean: string }[] };
  version?: { name_clean: string } | null;
  motd?: { clean: string };
};

const FACTS: [string, string][] = [
  ["Pack", "BETTER FANTASY, about 320 mods"],
  ["Version", "Minecraft 1.21.1 on NeoForge"],
  ["Host", "Spare PC at home on a wired connection"],
  ["Reachable through", "playit.gg tunnel, so no ports are opened on the home router and the home IP stays hidden"],
  ["Seats", "8 players"],
];

const HISTORY: [string, string][] = [
  ["Aternos", "Where the world started. The world was exported and carried over when the server moved."],
  ["Oracle Cloud", "Network, firewall rule and startup script were ready, but the ARM instance never launched: every attempt failed with \"out of host capacity.\""],
  ["Spare PC + tunnel", "Where it runs now. The server listens only on localhost and the tunnel gives friends one hostname to join."],
];

const CHANGES = [
  "Added Chunky (world pre-generation) and Simple Backups on the server only.",
  "Added Carry On to both server and client profile.",
  "Removed Born in Chaos.",
  "Ice and Fire config: tamed dragons can't grief, wild ones can, longer breath time.",
];

function Minecraft() {
  const [host, setHost] = useState<string | null | undefined>(undefined); // undefined = loading
  const [status, setStatus] = useState<Status | null>(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shown, setShown] = useState(false); // hidden until asked for, so the address isn't on screen by default

  useEffect(() => {
    document.title = "Minecraft server";
    supabase.from("minecraft_server").select("host").maybeSingle().then(({ data }) => setHost(data?.host ?? null));
  }, []);

  const check = useCallback(async () => {
    if (!host) return;
    try {
      const r = await fetch(statusUrl(host), { cache: "no-store" });
      if (!r.ok) throw new Error(String(r.status));
      setStatus(await r.json()); setFailed(false);
    } catch { setFailed(true); }
  }, [host]);

  useEffect(() => {
    check();
    const t = setInterval(check, 60_000); // the status service caches for a minute
    return () => clearInterval(t);
  }, [check]);

  if (host === undefined) return <p className="empty">Loading…</p>;
  if (host === null) return <><h1>Minecraft server</h1><p className="lede">No server address is set yet. Add it with <code>MINECRAFT_HOST</code> and <code>pnpm seed</code>.</p></>;

  const label = failed ? "Unknown" : !status ? "Checking…" : status.online ? "Online" : "Offline";
  const tone = status?.online && !failed ? "t-interview" : status && !failed ? "t-rejected" : "";

  return (
    <>
      <h1>Minecraft server</h1>
      <p className="lede">A modded server for friends, self-hosted on a spare PC at home. This page checks whether it is up right now.</p>
      <div className="total">
        <b>{label}{status?.online && status.players && <small>{status.players.online} of {status.players.max} playing</small>}</b>
        <span className={`pill ${tone}`}>{failed ? "status service unreachable" : status ? `checked ${new Date(status.retrieved_at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}` : "…"}</span>
      </div>
      {status && !status.online && !failed && <p className="lede" style={{ marginTop: 10 }}>The PC is switched off when nobody is playing, so offline is the normal state.</p>}

      <div className="rows" style={{ marginTop: 24 }}>
        <div className="row">
          <div className="co mono-co">{shown ? host : "Address hidden"}</div>
          <div className="st"><button className="btn" aria-expanded={shown} onClick={() => setShown(!shown)}>{shown ? "Hide address" : "Show address"}</button> <button className="btn" onClick={() => navigator.clipboard.writeText(host).then(() => setCopied(true))}>{copied ? "Copied" : "Copy address"}</button></div>
          <div className="sub">Server address{status?.online && status.version ? ` · ${status.version.name_clean}` : ""}</div>
        </div>
      </div>

      {status?.online && <Players status={status} />}
      <About />
      <footer className="mono">Status from mcstatus.io, refreshed every minute.</footer>
    </>
  );
}

// Who is on and the server's message of the day. Servers may send an empty player list even when people are on.
function Players({ status }: { status: Status }) {
  const names = status.players?.list ?? [];
  return (
    <>
      {status.motd?.clean && <p className="lede" style={{ marginTop: 10 }}>&ldquo;{status.motd.clean}&rdquo;</p>}
      <h2>Playing now</h2>
      {names.length
        ? <div className="rows">{names.map((p) => <div className="row" key={p.uuid}><div className="co">{p.name_clean}</div></div>)}</div>
        : <p className="empty">The server didn&apos;t share player names.</p>}
    </>
  );
}

function About() {
  return (
    <>
      <h2>Setup</h2>
      <div className="card"><dl>{FACTS.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div>

      <h2>How it got here</h2>
      <div className="rows">
        {HISTORY.map(([k, v], i) => <div className="row" key={k}><div className="co">{k}</div><div className="st"><span className="mono">0{i + 1}</span></div><div className="sub">{v}</div></div>)}
      </div>

      <h2>Changes on top of the pack</h2>
      <div className="rows">{CHANGES.map((c) => <div className="row" key={c}><div className="sub">{c}</div></div>)}</div>
    </>
  );
}

// What the page looks like while the server is on, for demo logins. Everything here is made up and
// fixed in this file: it never reads the minecraft_server table, so the real address can't reach a demo login.
const EXAMPLE: Status = {
  online: true,
  retrieved_at: Date.now(),
  players: { online: 3, max: 8, list: [
    { uuid: "example-1", name_clean: "RebarRaccoon" },
    { uuid: "example-2", name_clean: "CopperKettle" },
    { uuid: "example-3", name_clean: "SlabPour" },
  ] },
  version: { name_clean: "1.21.1" },
  motd: { clean: "BETTER FANTASY · friends only" },
};

function MinecraftExample() {
  const [copied, setCopied] = useState(false);
  const status = EXAMPLE;
  useEffect(() => { document.title = "Minecraft server"; }, []);
  return (
    <>
      <span className="pill demo-pill page-pill">Example data</span>
      <h1>Minecraft server</h1>
      <p className="lede">A modded server for friends, self-hosted on a spare PC at home. This is an example of the page while the server is on. The names and address are made up.</p>
      <div className="total">
        <b>Online<small>{status.players!.online} of {status.players!.max} playing</small></b>
        <span className="pill t-interview">checked {new Date(status.retrieved_at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</span>
      </div>
      <div className="rows" style={{ marginTop: 24 }}>
        <div className="row">
          <div className="co mono-co">play.example.net</div>
          <div className="st"><button className="btn" onClick={() => navigator.clipboard.writeText("play.example.net").then(() => setCopied(true))}>{copied ? "Copied" : "Copy address"}</button></div>
          <div className="sub">Server address · {status.version!.name_clean}</div>
        </div>
      </div>
      <Players status={status} />
      <About />
      <footer className="mono">Example data. The live page checks mcstatus.io every minute.</footer>
    </>
  );
}

export default function MinecraftPage() {
  // Logins with minecraft access get the live page. A demo login without it gets the example and never queries the server address.
  return <Gate need="minecraft" allowDemo>{(_user, apps) => (apps.includes("minecraft") ? <Minecraft /> : <MinecraftExample />)}</Gate>;
}
