// Sample data for the three demo logins. The companies are well-known names used as examples; every
// application, status, person and job site is invented and none of it comes from the real tracker.
// The three accounts are different sizes on purpose (large, medium, brand new) so the stats, filters
// and empty states can all be shown. Dates are relative to today so the demo never goes stale.

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const day = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };
// nth most recent weekday (0 = today, or last Friday on a weekend), so timesheet rows never land on Sat/Sun.
const workday = (n) => { const d = new Date(); for (;;) { if (d.getDay() % 6 && n-- === 0) return iso(d); d.setDate(d.getDate() - 1); } };
const month = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "long", year: "numeric" });
const app = (ago, company, role, type, status, details = null) => {
  const applied = type === "unsubmitted" ? null : day(ago);
  return { company, role, type, status, details, applied, group_name: applied ? month(applied) : "Drafts" };
};

const SAMPLE = "Sample data: well-known companies used as examples. None of these applications are real.";
const GMAIL = "Sample data. On the real account a daily job reads Gmail for confirmations, interview invites and rejections, then writes the changes here through the same server-side path the seed script uses.";

export const users = {
  // Large account: about two months of steady applying.
  a: {
    board: {
      title: "Job search tracker (sample)",
      blurb: SAMPLE + " The app, the lock and the row-level security behind it are the real ones.",
      checked_note: GMAIL,
      watch: "Stripe take-home is due Thursday. Block two hours Wednesday night.",
      upcoming: [
        { when: "Tue · 10:30 AM", title: "Technical interview — Google", detail: "45 minutes, data structures and one React question. Invite arrived by email after the recruiter screen." },
        { when: "Thu · 5:00 PM", title: "Take-home due — Stripe", detail: "Small payments dashboard with auth. Submit a repo link and a short write-up." },
        { when: "Fri · 1:00 PM", title: "Recruiter screen — Shopify", detail: "30 minute intro call." },
      ],
      openings: [
        { meta: "Posted 2 days ago · Austin, TX", role: "Software Engineer, Early Career", company: "Tesla", tag: "New", fit: "Internal tools in React and Python.", watch: "Posting lists five days on site.", note: "Apply this week.", source: "company site" },
        { meta: "Posted 4 days ago · Remote", role: "Frontend Engineer I", company: "Figma", fit: "TypeScript and design-tool UI work.", watch: "Very high applicant count.", note: "Worth a tailored resume.", source: "job board" },
        { meta: "Posted 6 days ago · Austin, TX", role: "Associate Software Engineer", company: "Oracle", fit: "Java and SQL, structured new-grad program.", watch: "Team is assigned after the offer.", note: "Good fallback.", source: "company site" },
      ],
      contacts: [
        { name: "Priya Ostrander", org: "Google", note: "Recruiter (invented name). Scheduled both rounds, replies within a day." },
        { name: "Marcus Vale", org: "Dell", note: "Former classmate (invented name). Offered a referral once a junior role opens." },
        { name: "Elena Brandt", org: "Shopify", note: "Recruiter (invented name). Reached out after the application." },
      ],
    },
    applications: [
      app(1, "Tesla", "Software Engineer, Internal Tools", "applied", "Confirmation email received", "Austin, TX"),
      app(1, "Datadog", "Software Engineer I", "applied", "Confirmation email received", "Remote"),
      app(2, "Airbnb", "Frontend Engineer, New Grad", "applied", "Confirmation email received"),
      app(3, "Shopify", "Full-Stack Developer", "interview", "Recruiter screen Friday", "Remote"),
      app(3, "Atlassian", "Graduate Software Engineer", "applied", "Confirmation email received", "Austin, TX"),
      app(4, "Google", "Software Engineer, Early Career", "interview", "Technical interview Tuesday", "Austin, TX"),
      app(5, "Stripe", "Software Engineer, New Grad", "assessment", "Take-home due Thursday", "Remote"),
      app(6, "Apple", "Software Engineer, Web", "applied", "Confirmation email received", "Austin, TX"),
      app(7, "Spotify", "Web Engineer", "rejected", "Rejection email received"),
      app(8, "Microsoft", "Software Engineer", "assessment", "Online assessment submitted"),
      app(9, "Dell", "Software Engineer I", "applied", "Confirmation email received", "Round Rock, TX"),
      app(10, "Netflix", "UI Engineer", "rejected", "Position filled"),
      app(11, "Amazon", "Software Development Engineer I", "hold", "Hiring paused until January"),
      app(12, "IBM", "Associate Developer", "applied", "Confirmation email received", "Austin, TX"),
      app(13, "Uber", "Software Engineer I", "rejected", "Not moving forward"),
      app(14, "Salesforce", "Associate Software Engineer", "applied", "No reply yet"),
      app(15, "Adobe", "Software Development Engineer", "applied", "No reply yet"),
      app(17, "Meta", "Software Engineer, University Grad", "interview", "Recruiter screen done, waiting on next step"),
      app(18, "Slack", "Frontend Engineer", "rejected", "Automated rejection"),
      app(19, "Intel", "Software Engineer, Tools", "applied", "No reply yet"),
      app(21, "Oracle", "Applications Developer", "applied", "No reply yet", "Austin, TX"),
      app(22, "Lyft", "Software Engineer I", "rejected", "Not moving forward"),
      app(24, "Nvidia", "Software Engineer, Developer Tools", "applied", "No reply yet"),
      app(26, "PayPal", "Software Engineer I", "rejected", "Position closed"),
      app(27, "Cisco", "Software Engineer, New Grad", "assessment", "Coding assessment sent by email"),
      app(29, "Indeed", "Software Engineer I", "applied", "No reply yet", "Austin, TX"),
      app(31, "Zoom", "Web Developer", "rejected", "Not moving forward"),
      app(33, "Dropbox", "Software Engineer, New Grad", "applied", "No reply yet", "Remote"),
      app(35, "Samsung", "Software Engineer I", "applied", "No reply yet", "Austin, TX"),
      app(36, "Pinterest", "Frontend Developer", "rejected", "Not moving forward"),
      app(38, "Visa", "Associate Software Engineer", "applied", "No reply yet", "Austin, TX"),
      app(40, "Reddit", "Software Engineer I", "rejected", "Automated rejection"),
      app(42, "H-E-B", "Software Engineer I", "applied", "No reply yet", "San Antonio, TX"),
      app(44, "LinkedIn", "Junior Software Engineer", "rejected", "Position closed"),
      app(46, "USAA", "Software Engineer I", "applied", "No reply yet", "San Antonio, TX"),
      app(47, "Twilio", "Full-Stack Developer", "rejected", "Not moving forward"),
      app(49, "Charles Schwab", "Associate Software Developer", "applied", "No reply yet", "Austin, TX"),
      app(52, "Square", "Web Developer", "rejected", "Not moving forward"),
      app(54, "General Motors", "Software Developer, Early Career", "applied", "No reply yet", "Austin, TX"),
      app(56, "Intuit", "Software Engineer I", "rejected", "Rejection email received"),
      app(58, "AMD", "Software Engineer I", "applied", "No reply yet", "Austin, TX"),
      app(61, "Capital One", "Associate Software Engineer", "rejected", "Not moving forward", "Plano, TX"),
      app(0, "Tesla", "Software Engineer, Early Career", "unsubmitted", "Resume tailored, not sent"),
      app(0, "Figma", "Frontend Engineer I", "unsubmitted", "Needs a cover letter"),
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
      upcoming: [{ when: "Fri · 2:00 PM", title: "Recruiter call — Canva", detail: "30 minute intro call." }],
      openings: [
        { meta: "Posted 3 days ago · Remote", role: "Product Designer I", company: "Notion", tag: "New", fit: "Small design team, strong systems focus.", watch: "Portfolio review comes first.", note: "Update two case studies before applying.", source: "company site" },
      ],
      contacts: [{ name: "Dana Whitlock", org: "Canva", note: "Recruiter (invented name). Reached out after the application." }],
    },
    applications: [
      app(2, "Canva", "Product Designer", "interview", "Recruiter call Friday"),
      app(3, "Figma", "Product Designer, Early Career", "applied", "Confirmation email received"),
      app(5, "Duolingo", "UX Designer", "applied", "Confirmation email received", "Remote"),
      app(7, "Etsy", "Visual Designer", "assessment", "Design exercise due Monday"),
      app(9, "Squarespace", "Product Designer", "rejected", "Not moving forward"),
      app(12, "Nike", "Junior Designer", "applied", "No reply yet"),
      app(15, "Target", "UX Designer I", "applied", "No reply yet", "Minneapolis, MN"),
      app(18, "Disney", "Visual Designer", "rejected", "Position filled"),
      app(22, "Mailchimp", "Product Designer", "rejected", "Automated rejection"),
      app(25, "Asana", "Product Designer I", "applied", "No reply yet"),
      app(29, "Peloton", "UX Designer", "rejected", "Not moving forward"),
      app(0, "Notion", "Product Designer I", "unsubmitted", "Case studies need an update"),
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
      app(1, "HubSpot", "Support Engineer", "applied", "Confirmation email received", "Remote"),
      app(2, "Zendesk", "Technical Support Engineer", "applied", "Confirmation email received"),
      app(4, "Rackspace", "Cloud Support Associate", "applied", "No reply yet", "San Antonio, TX"),
    ],
    time: [],
  },
};

export const timeRows = (list) => list.map(([ago, job, start_time, end_time, break_min, notes]) => ({ work_date: workday(ago), job, start_time, end_time, break_min, notes }));
