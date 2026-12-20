export const metadata = { title: "Side apps" };

export default function Home() {
  return (
    <main className="wrap">
      <div className="mono" style={{ marginTop: 36 }}>carterlavigne.dev / apps</div>
      <h1>Side apps</h1>
      <p className="lede">Small tools built with Next.js and Supabase. The tracker and timesheet are private behind a login, and every table is locked with row-level security.</p>
      <div className="rows" style={{ marginTop: 24 }}>
        <a className="row link-row" href="/apps/tracker/">
          <div className="co">Job search tracker</div>
          <div className="sub">Every application, where it stands, and what is coming up.</div>
        </a>
        <a className="row link-row" href="/apps/timesheet/">
          <div className="co">Timesheet</div>
          <div className="sub">Log hours from a phone, see the week add up.</div>
        </a>
        <a className="row link-row" href="/apps/minecraft/">
          <div className="co">Minecraft server</div>
          <div className="sub">Live status of a self-hosted modded server. Public, no login.</div>
        </a>
      </div>
    </main>
  );
}
