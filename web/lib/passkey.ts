// Passkey unlock, same approach as the original tracker page: the login secret is stored as the
// passkey's user handle, which the platform keychain only hands back after Face ID / Touch ID.
// No server-side WebAuthn is needed; the released secret is then used to sign in to Supabase.

const rnd = (n: number) => crypto.getRandomValues(new Uint8Array(n));
const MAX_HANDLE_BYTES = 64; // WebAuthn limit for user.id

export const passkeysSupported = () =>
  typeof window !== "undefined" && !!window.PublicKeyCredential && !!navigator.credentials;

export async function createPasskey(email: string, password: string, label: string) {
  const handle = new TextEncoder().encode(`${email}\n${password}`);
  if (handle.byteLength > MAX_HANDLE_BYTES) throw new Error("Email and password are too long to fit in a passkey.");
  await navigator.credentials.create({
    publicKey: {
      challenge: rnd(32),
      rp: { id: location.hostname, name: "Carter LaVigne" },
      user: { id: handle, name: email, displayName: `${label} (${email})` },
      pubKeyCredParams: [
        { type: "public-key", alg: -7 },
        { type: "public-key", alg: -257 },
      ],
      authenticatorSelection: { residentKey: "required", requireResidentKey: true, userVerification: "required" },
      timeout: 60000,
    },
  });
}

export async function readPasskey(): Promise<{ email: string; password: string }> {
  const cred = (await navigator.credentials.get({
    publicKey: { challenge: rnd(32), rpId: location.hostname, userVerification: "required", allowCredentials: [], timeout: 60000 },
  })) as PublicKeyCredential | null;
  const handle = cred && (cred.response as AuthenticatorAssertionResponse).userHandle;
  if (!handle || !handle.byteLength) throw new Error("no handle");
  const [email, ...rest] = new TextDecoder().decode(handle).split("\n");
  return { email, password: rest.join("\n") };
}
