import { PREFERENCE_KEY, SIX_MONTHS, readPreferences, type Preferences } from "../../../../packages/telemetry/src/preferences";

function stored() { try { return localStorage.getItem(PREFERENCE_KEY); } catch { return null; } }
let preference = readPreferences(stored());
const listeners = new Set<() => void>();
export const privacySignal = () => Boolean((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl);
export const getPreferences = () => preference;
export const subscribePreferences = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const basicAllowed = () => preference.basic && !privacySignal();
export const optionalAllowed = () => preference.optional === "accepted" && !privacySignal();
export function setPreferences(value: Pick<Preferences, "basic" | "optional">) {
  preference = { ...value, expiresAt: Date.now() + SIX_MONTHS };
  try { localStorage.setItem(PREFERENCE_KEY, JSON.stringify(preference)); } catch { /* In-memory choice remains effective. */ }
  listeners.forEach((listener) => listener());
}
window.addEventListener("storage", (event) => {
  if (event.key === PREFERENCE_KEY || event.key === null) {
    preference = readPreferences(stored());
    listeners.forEach((listener) => listener());
  }
});
export function openPrivacyPreferences() { window.dispatchEvent(new Event("portfolio:privacy")); }
