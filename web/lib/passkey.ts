import { supabase } from "@/lib/supabase";

// Server-verified passkeys through Supabase Auth. The private key never leaves the device: Supabase
// sends a one-time challenge, the device signs it after Face ID / Touch ID, and Supabase checks the
// signature against the public key it stored when the passkey was added. No password is involved.

export const passkeysSupported = () =>
  typeof window !== "undefined" && !!window.PublicKeyCredential && !!navigator.credentials;

const cancelled = (e: unknown) => {
  const { name, code, cause } = e as { name?: string; code?: string; cause?: { name?: string } };
  return name === "NotAllowedError" || cause?.name === "NotAllowedError" || code === "ERROR_CEREMONY_ABORTED";
};

// Both return false when the person closes the prompt, and throw on a real failure.
export async function addPasskey(): Promise<boolean> {
  const { error } = await supabase.auth.registerPasskey();
  if (!error) return true;
  if (cancelled(error)) return false;
  throw error;
}

export async function signInWithPasskey(): Promise<boolean> {
  const { error } = await supabase.auth.signInWithPasskey();
  if (!error) return true;
  if (cancelled(error)) return false;
  throw error;
}
