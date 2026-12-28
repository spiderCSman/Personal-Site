import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const configured = Boolean(url && anonKey);

// The anon key is public by design. What a signed-in user can reach is decided by the
// row-level security policies in supabase/schema.sql, not by anything in this bundle.
export const supabase = createClient(url || "http://localhost", anonKey || "missing", {
  auth: { experimental: { passkey: true } }, // passkeys are opt-in while Supabase has them in beta
});
