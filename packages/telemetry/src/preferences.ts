export const PREFERENCE_KEY = "portfolio-privacy-v1";
export const SIX_MONTHS = 183 * 24 * 60 * 60 * 1000;
export type Preferences = { basic: boolean; optional: "pending" | "accepted" | "rejected"; expiresAt: number };
export function readPreferences(raw: string | null, now = Date.now()): Preferences {
  try {
    const value = JSON.parse(raw || "null");
    if (value && typeof value.basic === "boolean" && ["accepted", "rejected"].includes(value.optional) &&
      Number.isFinite(value.expiresAt) && value.expiresAt > now && value.expiresAt <= now + SIX_MONTHS + 1000) return { basic: value.basic, optional: value.optional, expiresAt: value.expiresAt };
  } catch { /* Storage is optional, not a prerequisite for browsing. */ }
  return { basic: true, optional: "pending", expiresAt: 0 };
}
