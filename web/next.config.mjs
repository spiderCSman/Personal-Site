// Static export: the build is plain HTML/CSS/JS that GitHub Pages can serve from docs/apps,
// next to the hand-written site. There is no Next.js server; Supabase is the only backend.
/** @type {import('next').NextConfig} */
export default {
  output: "export",
  basePath: "/apps",
  trailingSlash: true,
  images: { unoptimized: true },
};
