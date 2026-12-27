"use client";

import { Gate } from "@/components/Gate";
import { APPS } from "@/lib/apps";
import { DemoSwitcher } from "@/components/DemoSwitcher";

// Private menu. Signed-out visitors get the lock screen; signed-in logins see only their own tools.
export default function Home() {
  return (
    <Gate>
      {(user, apps) => {
        // Demo logins also get the Minecraft tile: that page shows example data to them and never reads the real server.
        const isDemo = (apps as string[]).includes("demo");
        const mine = APPS.filter((a) => apps.includes(a.key) || (isDemo && a.key === "minecraft"));
        return (
          <>
            <h1>Your tools</h1>
            <p className="lede">Signed in as {user.email}. This list comes from the database, and so does the data behind each one.</p>
            <div className="rows" style={{ marginTop: 24 }}>
              {mine.length ? mine.map((a) => (
                <a className="row link-row" href={a.href} key={a.key}>
                  <div className="co">{a.title}</div>
                  <div className="sub">{a.blurb}</div>
                </a>
              )) : <p className="empty">Nothing has been shared with this login yet.</p>}
            </div>
            <DemoSwitcher currentEmail={user.email} />
          </>
        );
      }}
    </Gate>
  );
}
