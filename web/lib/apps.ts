// The tools that can appear on the private menu. Which ones a login actually sees is decided by
// its rows in the app_access table (see supabase/schema.sql), never by this list.
export type AppKey = "tracker" | "timesheet" | "minecraft" | "todo";

export const APPS: { key: AppKey; title: string; blurb: string; href: string }[] = [
  { key: "tracker", title: "Job search tracker", blurb: "Every application, where it stands, and what is coming up.", href: "/apps/tracker/" },
  { key: "timesheet", title: "Timesheet", blurb: "Log hours from a phone, see the week add up.", href: "/apps/timesheet/" },
  { key: "minecraft", title: "Minecraft server", blurb: "Whether the server is up and who is on.", href: "/apps/minecraft/" },
  { key: "todo", title: "To-do list", blurb: "Tasks that follow you from phone to laptop.", href: "/apps/todo/" },
];
