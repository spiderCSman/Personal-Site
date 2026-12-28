// Encryption for the private tracker. Data is locked with a public key and opens only with the private
// key, which is itself locked with a passphrase. The passphrase and the opened data never leave this page.
const s = () => crypto.subtle;
const RSA = { name: "RSA-OAEP", hash: "SHA-256" } as const;
const b64 = (b: ArrayBuffer | Uint8Array) => { let t = ""; for (const x of new Uint8Array(b)) t += String.fromCharCode(x); return btoa(t); };
const ub64 = (t: string) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
const rnd = (n: number) => crypto.getRandomValues(new Uint8Array(n));

export type Wrapped = { v: 1; kdf: "PBKDF2-SHA256"; iterations: number; salt: string; iv: string; ct: string };
export type Locked = { v: 1; key: string; iv: string; ct: string };
export type PublicKey = { kty: string; n: string; e: string };
export const MIN_PASSPHRASE = 16;
const ITERATIONS = 1_000_000;

async function keyFrom(pass: string, salt: Uint8Array<ArrayBuffer>, iterations: number, use: KeyUsage) {
  const base = await s().importKey("raw", new TextEncoder().encode(pass.normalize("NFC")), "PBKDF2", false, ["deriveKey"]);
  return s().deriveKey({ name: "PBKDF2", salt, iterations, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, [use]);
}

export async function createVault(pass: string): Promise<{ public_key: PublicKey; wrapped_key: Wrapped }> {
  const pair = await s().generateKey({ ...RSA, modulusLength: 4096, publicExponent: new Uint8Array([1, 0, 1]) }, true, ["encrypt", "decrypt"]);
  const { kty, n, e } = await s().exportKey("jwk", pair.publicKey);
  const salt = rnd(16), iv = rnd(12);
  const ct = await s().encrypt({ name: "AES-GCM", iv }, await keyFrom(pass, salt, ITERATIONS, "encrypt"), await s().exportKey("pkcs8", pair.privateKey));
  return { public_key: { kty: kty!, n: n!, e: e! }, wrapped_key: { v: 1, kdf: "PBKDF2-SHA256", iterations: ITERATIONS, salt: b64(salt), iv: b64(iv), ct: b64(ct) } };
}

// Throws when the passphrase is wrong. The returned key can't be exported.
export async function openVault(pass: string, w: Wrapped): Promise<CryptoKey> {
  const pkcs8 = await s().decrypt({ name: "AES-GCM", iv: ub64(w.iv) }, await keyFrom(pass, ub64(w.salt), w.iterations, "decrypt"), ub64(w.ct));
  return s().importKey("pkcs8", pkcs8, RSA, false, ["decrypt"]);
}

export async function unlockData(priv: CryptoKey, d: Locked): Promise<unknown> {
  const aes = await s().importKey("raw", await s().decrypt({ name: "RSA-OAEP" }, priv, ub64(d.key)), "AES-GCM", false, ["decrypt"]);
  return JSON.parse(new TextDecoder().decode(await s().decrypt({ name: "AES-GCM", iv: ub64(d.iv) }, aes, ub64(d.ct))));
}

// Travels inside the job key, so the job refuses to lock data for anyone else's public key.
export async function fingerprint(k: PublicKey): Promise<string> {
  const h = new Uint8Array(await s().digest("SHA-256", new TextEncoder().encode(`${k.kty}.${k.n}.${k.e}`)));
  return Array.from(h, (x) => x.toString(16).padStart(2, "0")).join("");
}

// About 100 bits: 20 characters from 32 that are hard to mix up.
export function suggestPassphrase(): string {
  const set = "abcdefghijkmnpqrstuvwxyz23456789"; // no l, o, 0 or 1
  return Array.from(rnd(20), (x) => set[x & 31]).join("").replace(/(.{5})(?=.)/g, "$1-");
}

// Remembered devices: the opened private key is kept in this browser's IndexedDB as a CryptoKey that
// can't be exported, filed under the vault's fingerprint so a reset vault never matches an old key.
// The passphrase is not stored. Reading the locked data still needs a signed-in session.
const idb = <T,>(mode: IDBTransactionMode, run: (st: IDBObjectStore) => IDBRequest<T>) => new Promise<T>((res, rej) => {
  const open = indexedDB.open("clv-vault", 1);
  open.onupgradeneeded = () => open.result.createObjectStore("keys");
  open.onerror = () => rej(open.error);
  open.onsuccess = () => {
    const tx = open.result.transaction("keys", mode), req = run(tx.objectStore("keys"));
    tx.oncomplete = () => { open.result.close(); res(req.result); };
    tx.onerror = tx.onabort = () => { open.result.close(); rej(tx.error); };
  };
});
export async function rememberKey(pub: PublicKey, key: CryptoKey): Promise<boolean> {
  const id = await fingerprint(pub);
  try { await idb("readwrite", (st) => { st.clear(); return st.put(key, id); }); navigator.storage?.persist?.().catch(() => {}); return true; } catch { return false; }
}
export async function rememberedKey(pub: PublicKey): Promise<CryptoKey | null> {
  const id = await fingerprint(pub);
  try { return (await idb<CryptoKey | undefined>("readonly", (st) => st.get(id))) ?? null; } catch { return null; }
}
export const forgetKeys = () => idb("readwrite", (st) => st.clear()).then(() => true, () => false);
