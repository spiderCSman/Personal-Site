// Made-up data for the two demo logins. Every company, person and job site here is invented;
// none of it comes from the real tracker. Dates are relative to today so the demo never goes stale.

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const day = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };
// nth most recent weekday (0 = today, or last Friday on a weekend), so timesheet rows never land on Sat/Sun.
const workday = (n) => { const d = new Date(); for (;;) { if (d.getDay() % 6 && n-- === 0) return iso(d); d.setDate(d.getDate() - 1); } };
const month = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "long", year: "numeric" });
const app = (ago, company, role, type, status, details = null) => {
  const applied = type === "unsubmitted" ? null : day(ago);
  return { company, role, type, status, details, applied, group_name: applied ? month(applied) : "Drafts" };
};

export const users = {
  a: {
    board: {
      title: "Job search tracker",
      blurb: "Demo account. Every company below is made up; the app, the lock and the pipeline behind it are the real ones.",
      checked_note: "Demo data. On the real account a daily briefing reads Gmail for replies and writes the changes here.",
      watch: "Copperkettle take-home is due Thursday. Block two hours Wednesday night.",
      upcoming: [
        { when: "Tue · 10:30 AM", title: "Technical interview — Brindlewood Software", detail: "45 minutes, React and SQL. Second round after the recruiter screen." },
        { when: "Thu · 5:00 PM", title: "Take-home due — Copperkettle Pay", detail: "Small CRUD app with auth. Submit a repo link and a short write-up." },
      ],
      openings: [
        { meta: "Posted 2 days ago · Austin, TX", role: "Junior Full-Stack Developer", company: "Wrenfield Apps", tag: "New", fit: "Next.js and Postgres, small team, client-facing builds.", watch: "Posting asks for 2 years; the work listed reads entry level.", note: "Apply this week.", source: "company site" },
        { meta: "Posted 5 days ago · Remote", role: "Software Engineer I", company: "Thistledown Health", fit: "TypeScript front end with a REST backend.", watch: "On-call rotation mentioned once, no detail.", note: "Worth a tailored resume.", source: "job board" },
      ],
      contacts: [
        { name: "Priya Ostrander", org: "Brindlewood Software", note: "Recruiter. Scheduled both rounds, replies within a day." },
        { name: "Marcus Vale", org: "Larkmoor Logistics", note: "Former classmate. Offered a referral once a junior role opens." },
      ],
    },
    applications: [
      app(1, "Wrenfield Labs", "Frontend Developer", "applied", "Confirmation received"),
      app(2, "Tessellate Freight", "Junior Software Engineer", "applied", "Confirmation received", "Austin, TX"),
      app(3, "Pennywhistle Analytics", "Software Engineer I", "applied", "Confirmation received", "Remote"),
      app(4, "Brindlewood Software", "Full-Stack Developer", "interview", "Technical interview Tuesday", "Austin, TX"),
      app(5, "Copperkettle Pay", "Junior Web Developer", "assessment", "Take-home due Thursday", "Remote"),
      app(6, "Halloway & Finch", "Web Developer", "applied", "Confirmation received"),
      app(8, "Quillfeather Systems", "Associate Software Engineer", "rejected", "Position filled"),
      app(9, "Marlowe Street Studio", "React Developer", "applied", "Confirmation received", "Contract"),
      app(11, "Osprey Ridge Robotics", "Software Engineer, Tools", "hold", "Hiring paused until January"),
      app(12, "Larkmoor Logistics", "Junior Developer", "applied", "Confirmation received"),
      app(13, "Saltbox Commerce", "Frontend Engineer", "rejected", "Not moving forward"),
      app(17, "Glasshouse Learning", "Software Developer", "interview", "Recruiter screen done, waiting on next step", "Remote"),
      app(19, "Fennimore Data", "Junior Data Engineer", "rejected", "Not moving forward"),
      app(21, "Tamarack Mobile", "React Native Developer", "applied", "No reply yet"),
      app(24, "Driftwood Energy", "Software Engineer I", "applied", "No reply yet", "Houston, TX"),
      app(26, "Bellweather Insurance", "Application Developer", "rejected", "Automated rejection"),
      app(29, "Kestrel & Rowe", "Web Developer", "applied", "No reply yet"),
      app(33, "Ironbark Systems", "Associate Developer", "assessment", "Online assessment submitted", "San Antonio, TX"),
      app(36, "Clementine Health", "Frontend Developer", "rejected", "Not moving forward"),
      app(40, "Hollowell Maps", "Software Engineer I", "applied", "No reply yet", "Remote"),
      app(44, "Yarrow Financial", "Junior Software Engineer", "rejected", "Position closed"),
      app(47, "Pemberton Freight Tech", "Full-Stack Developer", "applied", "No reply yet"),
      app(52, "Sundial Scheduling", "Web Developer", "rejected", "Not moving forward"),
      app(58, "Addlestone Labs", "Software Engineer I", "applied", "No reply yet"),
      app(0, "Wrenfield Apps", "Junior Full-Stack Developer", "unsubmitted", "Resume tailored, not sent"),
      app(0, "Thistledown Health", "Software Engineer I", "unsubmitted", "Needs a cover letter"),
    ],
    time: [
      [0, "Maple Street remodel", "07:00", "15:30", 30, "Framing inspection"],
      [1, "Maple Street remodel", "07:00", "16:00", 30, null],
      [2, "Lot 14 warehouse", "06:30", "15:00", 30, "Slab pour"],
      [3, "Lot 14 warehouse", "07:00", "15:30", 30, null],
      [4, "Office", "09:00", "12:00", 0, "Submittals"],
      [5, "Maple Street remodel", "07:00", "15:30", 30, null],
      [6, "Maple Street remodel", "07:00", "15:30", 30, "Drywall delivery"],
      [7, "Lot 14 warehouse", "07:00", "17:00", 30, null],
      [8, "Lot 14 warehouse", "07:00", "15:30", 30, null],
    ],
  },
  b: {
    board: {
      title: "Job search tracker",
      blurb: "Second demo account. Different login, different rows, same tables.",
      checked_note: "Demo data.",
      watch: null,
      upcoming: [{ when: "Fri · 2:00 PM", title: "Recruiter call — Nettlebrook Design", detail: "30 minute intro call." }],
      openings: [],
      contacts: [{ name: "Dana Whitlock", org: "Nettlebrook Design", note: "Recruiter. Reached out after the application." }],
    },
    applications: [
      app(2, "Nettlebrook Design", "Product Designer", "interview", "Recruiter call Friday"),
      app(4, "Foxglove Interactive", "UX Designer", "applied", "Confirmation received"),
      app(7, "Amberline Studio", "Visual Designer", "applied", "Confirmation received", "Remote"),
      app(10, "Juniper Post", "Product Designer", "rejected", "Not moving forward"),
      app(15, "Corbel & Stone", "Junior Designer", "applied", "No reply yet"),
      app(22, "Windlass Media", "UX Designer", "rejected", "Position filled"),
    ],
    time: [
      [0, "Riverside clinic fit-out", "08:00", "16:30", 30, null],
      [1, "Riverside clinic fit-out", "08:00", "12:00", 0, "Half day"],
    ],
  },
};

export const timeRows = (list) => list.map(([ago, job, start_time, end_time, break_min, notes]) => ({ work_date: workday(ago), job, start_time, end_time, break_min, notes }));
