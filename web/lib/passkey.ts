// Passkey unlock, same approach as the original tracker page: the login secret is stored as the
// passkey's user handle, which the platform keychain only hands back after Face ID / Touch ID.
// No server-side WebAuthn is needed; the released secret is then used to sign in to Supabase.

const rnd = (n: number) => crypto.getRandomValues(new Uint8Array(n));
const MAX_HANDLE_BYTES = 64; // WebAuthn limit for user.id

export const passkeysSupported = () =>
  typeof window !== "undefined" && !!window.PublicKeyCredential && !!navigator.credentials;

// Other pages on this domain (the original tracker) have their own passkeys, and the browser would
// list them all. Remembering which credential ids belong to this app lets the prompt offer only those.
// The ids are not secret; the secret stays inside the passkey.
const KNOWN = "clv.apps.passkeys";
const b64 = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
function known(): string[] {
  try { const v = JSON.parse(localStorage.getItem(KNOWN) ?? "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string") : []; } catch { return []; }
}
function remember(id: ArrayBuffer) {
  try { localStorage.setItem(KNOWN, JSON.stringify([...new Set([...known(), b64(id)])])); } catch { /* private mode: the full list is shown instead */ }
}

export async function createPasskey(email: string, password: string, label: string) {
  const handle = new TextEncoder().encode(`${email}\n${password}`);
  if (handle.byteLength > MAX_HANDLE_BYTES) throw new Error("Email and password are too long to fit in a passkey.");
  const cred = (await navigator.credentials.create({
    publicKey: {
      challenge: rnd(32),
      rp: { id: location.hostname, name: "Carter LaVigne" },
      user: { id: handle, name: `Apps sign-in: ${email}`, displayName: `${label} (${email})` },
      pubKeyCredParams: [
        { type: "public-key", alg: -7 },
        { type: "public-key", alg: -257 },
      ],
      authenticatorSelection: { residentKey: "required", requireResidentKey: true, userVerification: "required" },
      timeout: 60000,
    },
  })) as PublicKeyCredential | null;
  if (cred) remember(cred.rawId);
}

export async function readPasskey(): Promise<{ email: string; password: string }> {
  const allowCredentials = known().map((id) => ({ type: "public-key" as const, id: unb64(id) }));
  const cred = (await navigator.credentials.get({
    publicKey: { challenge: rnd(32), rpId: location.hostname, userVerification: "required", allowCredentials, timeout: 60000 },
  })) as PublicKeyCredential | null;
  const handle = cred && (cred.response as AuthenticatorAssertionResponse).userHandle;
  if (!handle || !handle.byteLength) throw new Error("no handle");
  const [email, ...rest] = new TextDecoder().decode(handle).split("\n");
  // A passkey from another page on this domain holds a different kind of secret; reject it here.
  if (!email.includes("@") || !rest.length) throw new Error("not an apps passkey");
  remember(cred!.rawId);
  return { email, password: rest.join("\n") };
}
