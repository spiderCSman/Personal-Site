// Auto-lock. The time of the last click, key, scroll or touch is kept in localStorage, so every open
// tab shares one clock and a tab reopened after the limit starts locked.
export const IDLE_MINUTES = 15;
const KEY = "clv.apps.active";
const LIMIT = IDLE_MINUTES * 60_000;

export function idleExpired(now = Date.now()): boolean {
  try { const t = Number(localStorage.getItem(KEY)); return t > 0 && now - t >= LIMIT; } catch { return false; }
}
export function markActive(now = Date.now()) {
  try { localStorage.setItem(KEY, String(now)); } catch { /* storage blocked: Lock still works */ }
}

// Calls onIdle once the limit passes. Activity after the limit locks instead of resetting the clock,
// so waking a sleeping laptop with a click can't keep the page open.
export function watchIdle(onIdle: () => void): () => void {
  let done = false, last = 0;
  const check = () => { if (!done && idleExpired()) { done = true; onIdle(); } return done; };
  const active = () => { if (check() || Date.now() - last < 5_000) return; last = Date.now(); markActive(last); };
  const events = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
  if (!check()) markActive();
  events.forEach((e) => window.addEventListener(e, active, { passive: true, capture: true }));
  document.addEventListener("visibilitychange", check);
  const timer = setInterval(check, 15_000);
  return () => {
    done = true; clearInterval(timer);
    events.forEach((e) => window.removeEventListener(e, active, { capture: true }));
    document.removeEventListener("visibilitychange", check);
  };
}
