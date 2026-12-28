"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { Gate } from "@/components/Gate";
import { RlsCheck } from "@/components/RlsCheck";
import { TrackerVault } from "@/components/TrackerVault";
import { TrackerView, type Application, type Board } from "@/components/TrackerView";
import { supabase } from "@/lib/supabase";

// Demo logins: plain rows of sample data.
function DemoTracker({ user }: { user: User }) {
  const [board, setBoard] = useState<Board | null>(null);
  const [apps, setApps] = useState<Application[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    document.title = "Job search tracker";
    let live = true;
    // Neither query filters by user. Row-level security returns only this user's rows.
    Promise.all([
      supabase.from("tracker_boards").select("*").maybeSingle(),
      supabase.from("applications").select("*").order("applied", { ascending: false, nullsFirst: false }),
    ]).then(([b, a]) => {
      if (!live) return;
      if (b.error || a.error) { setError((b.error ?? a.error)!.message); return; }
      setBoard(b.data as Board | null); setApps((a.data ?? []) as Application[]);
    });
    return () => { live = false; };
  }, [user.id]);

  if (error) return <p className="empty">Couldn&apos;t load the tracker: {error}</p>;
  if (!apps) return <p className="empty">Loading…</p>;
  return (
    <TrackerView board={board} apps={apps}>
      <RlsCheck table="applications" userId={user.id} spoofRow={{ company: "RLS probe", role: "probe", type: "applied" }} />
    </TrackerView>
  );
}

export default function TrackerPage() {
  // The gate's list includes the 'demo' flag, which is not an app.
  return <Gate need="tracker">{(user, apps) => ((apps as string[]).includes("demo") ? <DemoTracker user={user} key={user.id} /> : <TrackerVault key={user.id} />)}</Gate>;
}
