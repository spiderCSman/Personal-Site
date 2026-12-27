// Sample data for the three demo logins. Every company, application, status, person and job site is
// made up, and none of it comes from the real tracker, which is a separate encrypted file.
// The three accounts are different sizes on purpose (large, medium, brand new) so the stats, filters
// and empty states can all be shown. Dates are relative to today so the demo never goes stale.

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const day = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };
// nth most recent workday (0 = today, or the last workday before it), so timesheet rows never land on
// a weekend or on Dec 24, Dec 25 or Jan 1.
const OFF = new Set(["12-24", "12-25", "01-01"]);
const isWorkday = (d) => d.getDay() % 6 !== 0 && !OFF.has(iso(d).slice(5));
const workday = (n) => { const d = new Date(); for (;;) { if (isWorkday(d) && n-- === 0) return iso(d); d.setDate(d.getDate() - 1); } };
const month = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "long", year: "numeric" });
const app = (ago, company, role, type, status, details = null) => {
  const applied = type === "unsubmitted" ? null : day(ago);
  return { company, role, type, status, details, applied, group_name: applied ? month(applied) : "Drafts" };
};

const SAMPLE = "Sample data: every company and application here is made up.";
const GMAIL = "Sample data. On my real tracker, a scheduled job reads my job email each morning and updates an encrypted file. This demo is loaded by the seed script.";

export const users = {
  // Large account: about two months of steady applying.
  a: {
    board: {
      title: "Job search tracker (sample)",
      blurb: SAMPLE + " This is a demo account. My real tracker is separate and private.",
      checked_note: GMAIL,
      watch: "Copperkettle Pay take-home is due Thursday. Block two hours Wednesday night.",
      upcoming: [
        { when: "Tue · 10:30 AM", title: "Technical interview — Brindlewood Software", detail: "45 minutes, data structures and one React question. Invite arrived by email after the recruiter screen." },
        { when: "Thu · 5:00 PM", title: "Take-home due — Copperkettle Pay", detail: "Small payments dashboard with auth. Submit a repo link and a short write-up." },
        { when: "Fri · 1:00 PM", title: "Recruiter screen — Glasshouse Learning", detail: "30 minute intro call." },
      ],
      openings: [
        { meta: "Posted 2 days ago · Austin, TX", role: "Software Engineer, Early Career", company: "Wrenfield Apps", tag: "New", fit: "Internal tools in React and Python.", watch: "Posting lists five days on site.", note: "Apply this week.", source: "company site" },
        { meta: "Posted 4 days ago · Remote", role: "Frontend Engineer I", company: "Thistledown Health", fit: "TypeScript and design-tool UI work.", watch: "Very high applicant count.", note: "Worth a tailored resume.", source: "job board" },
        { meta: "Posted 6 days ago · Austin, TX", role: "Associate Software Engineer", company: "Pemberton Freight Tech", fit: "Java and SQL, structured new-grad program.", watch: "Team is assigned after the offer.", note: "Good fallback.", source: "company site" },
      ],
      contacts: [
        { name: "Priya Ostrander", org: "Brindlewood Software", note: "Recruiter (invented name). Scheduled both rounds, replies within a day." },
        { name: "Marcus Vale", org: "Larkmoor Logistics", note: "Former classmate (invented name). Offered a referral once a junior role opens." },
        { name: "Elena Brandt", org: "Glasshouse Learning", note: "Recruiter (invented name). Reached out after the application." },
      ],
    },
    applications: [
      app(1, "Wrenfield Apps", "Software Engineer, Internal Tools", "applied", "Confirmation email received", "Austin, TX"),
      app(1, "Pennywhistle Analytics", "Software Engineer I", "applied", "Confirmation email received", "Remote"),
      app(2, "Wrenfield Labs", "Frontend Engineer, New Grad", "applied", "Confirmation email received"),
      app(3, "Glasshouse Learning", "Full-Stack Developer", "interview", "Recruiter screen Friday", "Remote"),
      app(3, "Tessellate Freight", "Graduate Software Engineer", "applied", "Confirmation email received", "Austin, TX"),
      app(4, "Brindlewood Software", "Software Engineer, Early Career", "interview", "Technical interview Tuesday", "Austin, TX"),
      app(5, "Copperkettle Pay", "Software Engineer, New Grad", "assessment", "Take-home due Thursday", "Remote"),
      app(6, "Halloway & Finch", "Software Engineer, Web", "applied", "Confirmation email received", "Austin, TX"),
      app(7, "Quillfeather Systems", "Web Engineer", "rejected", "Rejection email received"),
      app(8, "Ironbark Systems", "Software Engineer", "assessment", "Online assessment submitted"),
      app(9, "Larkmoor Logistics", "Software Engineer I", "applied", "Confirmation email received", "Round Rock, TX"),
      app(10, "Saltbox Commerce", "UI Engineer", "rejected", "Position filled"),
      app(11, "Osprey Ridge Robotics", "Software Development Engineer I", "hold", "Hiring paused until January"),
      app(12, "Marlowe Street Studio", "Associate Developer", "applied", "Confirmation email received", "Austin, TX"),
      app(13, "Fennimore Data", "Software Engineer I", "rejected", "Not moving forward"),
      app(14, "Tamarack Mobile", "Associate Software Engineer", "applied", "No reply yet"),
      app(15, "Driftwood Energy", "Software Development Engineer", "applied", "No reply yet"),
      app(17, "Kestrel & Rowe", "Software Engineer, University Grad", "interview", "Recruiter screen done, waiting on next step"),
      app(18, "Bellweather Insurance", "Frontend Engineer", "rejected", "Automated rejection"),
      app(19, "Hollowell Maps", "Software Engineer, Tools", "applied", "No reply yet"),
      app(21, "Pemberton Freight Tech", "Applications Developer", "applied", "No reply yet", "Austin, TX"),
      app(22, "Clementine Health", "Software Engineer I", "rejected", "Not moving forward"),
      app(24, "Addlestone Labs", "Software Engineer, Developer Tools", "applied", "No reply yet"),
      app(26, "Yarrow Financial", "Software Engineer I", "rejected", "Position closed"),
      app(27, "Sundial Scheduling", "Software Engineer, New Grad", "assessment", "Coding assessment sent by email"),
      app(29, "Bramblecote Software", "Software Engineer I", "applied", "No reply yet", "Austin, TX"),
      app(31, "Lanternfish Media", "Web Developer", "rejected", "Not moving forward"),
      app(33, "Cobblemoor Cloud", "Software Engineer, New Grad", "applied", "No reply yet", "Remote"),
      app(35, "Hearthwick Devices", "Software Engineer I", "applied", "No reply yet", "Austin, TX"),
      app(36, "Mossgrove Studio", "Frontend Developer", "rejected", "Not moving forward"),
      app(38, "Tinderwick Payments", "Associate Software Engineer", "applied", "No reply yet", "Austin, TX"),
      app(40, "Kettleburn Forums", "Software Engineer I", "rejected", "Automated rejection"),
      app(42, "Pecan Hollow Grocers", "Software Engineer I", "applied", "No reply yet", "San Antonio, TX"),
      app(44, "Fernwick Networks", "Junior Software Engineer", "rejected", "Position closed"),
      app(46, "Hackberry Mutual", "Software Engineer I", "applied", "No reply yet", "San Antonio, TX"),
      app(47, "Signalwick Labs", "Full-Stack Developer", "rejected", "Not moving forward"),
      app(49, "Cedar Bluff Investing", "Associate Software Developer", "applied", "No reply yet", "Austin, TX"),
      app(52, "Quayside Registers", "Web Developer", "rejected", "Not moving forward"),
      app(54, "Ridgeback Motorworks", "Software Developer, Early Career", "applied", "No reply yet", "Austin, TX"),
      app(56, "Abacus Hill Software", "Software Engineer I", "rejected", "Rejection email received"),
      app(58, "Siltstone Semiconductor", "Software Engineer I", "applied", "No reply yet", "Austin, TX"),
      app(61, "Mesquite Ridge Financial", "Associate Software Engineer", "rejected", "Not moving forward", "Plano, TX"),
      app(0, "Wrenfield Apps", "Software Engineer, Early Career", "unsubmitted", "Resume tailored, not sent"),
      app(0, "Thistledown Health", "Frontend Engineer I", "unsubmitted", "Needs a cover letter"),
    ],
    todos: [
      ["Block two hours Wednesday for the Copperkettle Pay take-home", false],
      ["Practice one array and one React question", false],
      ["Tailor resume for Wrenfield Apps", false],
      ["Order drywall for Maple Street", false],
      ["Send thank-you note to Priya", true],
      ["Submit last week's hours", true],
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
      [9, "Office", "08:00", "12:30", 0, "Pay applications"],
      [10, "Maple Street remodel", "07:00", "15:30", 30, null],
      [11, "Lot 14 warehouse", "07:00", "15:30", 30, "Steel delivery"],
      [12, "Lot 14 warehouse", "06:30", "15:00", 30, null],
      [13, "Maple Street remodel", "07:00", "15:30", 30, "Walkthrough with owner"],
    ],
  },
  // Medium account: a different person, different field, a few weeks in.
  b: {
    board: {
      title: "Job search tracker (sample)",
      blurb: SAMPLE + " Second login: different rows, same tables.",
      checked_note: GMAIL,
      watch: null,
      upcoming: [{ when: "Fri · 2:00 PM", title: "Recruiter call — Nettlebrook Design", detail: "30 minute intro call." }],
      openings: [
        { meta: "Posted 3 days ago · Remote", role: "Product Designer I", company: "Larkspur Docs", tag: "New", fit: "Small design team, strong systems focus.", watch: "Portfolio review comes first.", note: "Update two case studies before applying.", source: "company site" },
      ],
      contacts: [{ name: "Dana Whitlock", org: "Nettlebrook Design", note: "Recruiter (invented name). Reached out after the application." }],
    },
    applications: [
      app(2, "Nettlebrook Design", "Product Designer", "interview", "Recruiter call Friday"),
      app(3, "Foxglove Interactive", "Product Designer, Early Career", "applied", "Confirmation email received"),
      app(5, "Amberline Studio", "UX Designer", "applied", "Confirmation email received", "Remote"),
      app(7, "Juniper Post", "Visual Designer", "assessment", "Design exercise due Monday"),
      app(9, "Corbel & Stone", "Product Designer", "rejected", "Not moving forward"),
      app(12, "Windlass Media", "Junior Designer", "applied", "No reply yet"),
      app(15, "Harrowgate Goods", "UX Designer I", "applied", "No reply yet", "Minneapolis, MN"),
      app(18, "Starling Lane Pictures", "Visual Designer", "rejected", "Position filled"),
      app(22, "Postwhistle Mail", "Product Designer", "rejected", "Automated rejection"),
      app(25, "Tallowmere Software", "Product Designer I", "applied", "No reply yet"),
      app(29, "Gristmill Fitness", "UX Designer", "rejected", "Not moving forward"),
      app(0, "Larkspur Docs", "Product Designer I", "unsubmitted", "Case studies need an update"),
    ],
    todos: [
      ["Update two case studies", false],
      ["Finish the Juniper Post design exercise", false],
      ["Confirm Friday's recruiter call", true],
    ],
    time: [
      [0, "Riverside clinic fit-out", "08:00", "16:30", 30, null],
      [1, "Riverside clinic fit-out", "08:00", "12:00", 0, "Half day"],
      [2, "Riverside clinic fit-out", "08:00", "16:30", 30, "Ceiling grid"],
      [3, "Harbor Lane office", "08:00", "15:00", 30, null],
      [5, "Harbor Lane office", "08:00", "16:30", 30, "Punch list"],
    ],
  },
  // Brand-new account: shows the near-empty state. No hours logged yet.
  c: {
    board: {
      title: "Job search tracker (sample)",
      blurb: SAMPLE + " Third login: a search that started this week.",
      checked_note: GMAIL,
      watch: null,
      upcoming: [],
      openings: [],
      contacts: [],
    },
    applications: [
      app(1, "Cinderbrook CRM", "Support Engineer", "applied", "Confirmation email received", "Remote"),
      app(2, "Quarry Lane Support", "Technical Support Engineer", "applied", "Confirmation email received"),
      app(4, "Cattail Hosting", "Cloud Support Associate", "applied", "No reply yet", "San Antonio, TX"),
    ],
    todos: [],
    time: [],
  },
};

export const timeRows = (list) => list.map(([ago, job, start_time, end_time, break_min, notes]) => ({ work_date: workday(ago), job, start_time, end_time, break_min, notes }));
