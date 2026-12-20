"use client";

import { Gate } from "@/components/Gate";
import { APPS, PUBLIC_LINKS } from "@/lib/apps";
import { DemoSwitcher } from "@/components/DemoSwitcher";

// Private menu. Signed-out visitors get the lock screen; signed-in logins see only their own tools.
export default function Home() {
  return (
    <Gate>
      {(user, apps) => {
        const mine = APPS.filter((a) => apps.includes(a.key));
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
              {PUBLIC_LINKS.map((a) => (
                <a className="row link-row" href={a.href} key={a.href}>
                  <div className="co">{a.title}</div>
                  <div className="sub">{a.blurb}</div>
                </a>
              ))}
            </div>
            <DemoSwitcher currentEmail={user.email} />
          </>
        );
      }}
    </Gate>
  );
}
