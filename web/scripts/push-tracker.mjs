// Locks a tracker file and saves it to Supabase. Used by the daily job.
// Usage: TRACKER_JOB_KEY=... node web/scripts/push-tracker.mjs <plaintext.json>
//
// The job key can only replace the locked data. It can't read it, and neither can this script once it
// is sent. Needs Node 18+ and nothing installed. The URL and public key are public by design.
import { webcrypto as c, createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const { TRACKER_JOB_KEY = "", SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = process.env;
const [token, pin] = TRACKER_JOB_KEY.trim().split(".");
const src = process.argv[2];
const stop = (m) => { console.error(m); process.exit(1); };
if (!src || !token || !/^[0-9a-f]{64}$/.test(pin ?? "") || !SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) stop("Need a file, TRACKER_JOB_KEY, SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY.");

const plain = readFileSync(src);
let parsed;
try { parsed = JSON.parse(plain); } catch { stop("That file isn't valid JSON."); } // never echo the contents
if (!Array.isArray(parsed.applications) || !parsed.updated) stop("That file doesn't look like the tracker.");

async function rpc(name, body) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, { method: "POST", headers: { apikey: SUPABASE_PUBLISHABLE_KEY, "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) stop(`Supabase refused ${name} (${r.status}).`);
  return r.json();
}

const pub = await rpc("tracker_public_key", { p_token: token });
if (!pub) stop("The job key wasn't accepted.");
if (createHash("sha256").update(`${pub.kty}.${pub.n}.${pub.e}`).digest("hex") !== pin) stop("The public key doesn't match the job key. Nothing was sent.");

const s = c.subtle, b64 = (b) => Buffer.from(b).toString("base64");
const rsa = await s.importKey("jwk", { ...pub, alg: "RSA-OAEP-256", ext: true }, { name: "RSA-OAEP", hash: "SHA-256" }, false, ["encrypt"]);
const dek = c.getRandomValues(new Uint8Array(32)), iv = c.getRandomValues(new Uint8Array(12));
const ct = await s.encrypt({ name: "AES-GCM", iv }, await s.importKey("raw", dek, "AES-GCM", false, ["encrypt"]), plain);
const at = await rpc("tracker_push", { p_token: token, p_data: { v: 1, key: b64(await s.encrypt({ name: "RSA-OAEP" }, rsa, dek)), iv: b64(iv), ct: b64(ct) } });
console.log(`Saved ${parsed.applications.length} applications, locked, at ${at}.`);
