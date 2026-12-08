import type { TelemetryEvent } from "@portfolio/telemetry";
import type { Analytics } from "firebase/analytics";
import type { FirebasePerformance } from "firebase/performance";

const env = import.meta.env;
let analytics: Analytics | undefined;
let perf: FirebasePerformance | undefined;
let analyticsSdk: typeof import("firebase/analytics") | undefined;
let performanceSdk: typeof import("firebase/performance") | undefined;
let allowed = () => false;
let inAdmin = () => false;
let ready = false;
let initialized: Promise<void> | undefined;
let epoch = 0;
const consent = {
  analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied",
} as const;
function cleanPage() {
  const parts = location.pathname.split("/").filter(Boolean);
  const locale = parts[0] === "en" ? "en" : "es";
  const suffix = inAdmin() ? "/admin" : parts[1] === "projects" ? "/projects/_" : parts[1] === "privacy" ? "/privacy" : parts.length === 1 ? "" : "/not-found";
  return { page_location: `${location.origin}/${locale}${suffix}`, page_title: inAdmin() ? "Administration" : "Portfolio", page_referrer: "", app_area: inAdmin() ? "admin" : "public" };
}
export async function initialize(check: () => boolean, admin: () => boolean) {
  allowed = check;
  inAdmin = admin;
  if (initialized) return initialized;
  initialized = (async () => {
    const { app } = await import("./firebase");
    if (!app || !allowed()) return;
    if (!analytics && env.VITE_ANALYTICS_ENABLED === "true" && /^G-[A-Z0-9]+$/.test(env.VITE_FIREBASE_MEASUREMENT_ID || "")) {
      try {
        analyticsSdk = await import("firebase/analytics");
        if (await analyticsSdk.isSupported() && allowed()) {
          analyticsSdk.setConsent(consent);
          analytics = analyticsSdk.initializeAnalytics(app, { config: {
            send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
            ...cleanPage(),
          } });
          analyticsSdk.setDefaultEventParameters(cleanPage());
        }
      } catch { /* Either SDK may fail independently. */ }
    }
    if (!perf && env.VITE_PERFORMANCE_ENABLED === "true" && allowed()) {
      try {
        performanceSdk = await import("firebase/performance");
        if (allowed() && typeof indexedDB !== "undefined" && typeof performance.getEntriesByType === "function") perf = performanceSdk.initializePerformance(app, { instrumentationEnabled: !inAdmin(), dataCollectionEnabled: true });
      } catch { /* A blocked SDK must not prevent browsing. */ }
    }
    ready = true;
    if (!allowed()) disable();
  })().finally(() => { initialized = undefined; });
  return initialized;
}
export function enable(admin: boolean) {
  if (!allowed()) return;
  if (ready && ((!analytics && env.VITE_ANALYTICS_ENABLED === "true") || (!perf && env.VITE_PERFORMANCE_ENABLED === "true"))) {
    void initialize(allowed, inAdmin).catch(() => {});
  }
  if (!ready) return;
  if (analytics && analyticsSdk) {
    analyticsSdk.setConsent(consent);
    analyticsSdk.setAnalyticsCollectionEnabled(analytics, true);
  }
  if (perf) { perf.instrumentationEnabled = !admin; perf.dataCollectionEnabled = true; }
  setArea(admin);
}
export function disable() {
  epoch++;
  if (analytics && analyticsSdk) {
    analyticsSdk.setAnalyticsCollectionEnabled(analytics, false);
    analyticsSdk.setConsent({ ...consent, analytics_storage: "denied" });
  }
  if (perf) { perf.instrumentationEnabled = false; perf.dataCollectionEnabled = false; }
}
export function setArea(admin: boolean) {
  if (analyticsSdk && analytics) analyticsSdk.setDefaultEventParameters(cleanPage());
  if (perf) perf.instrumentationEnabled = allowed() && !admin;
}
export function record(event: TelemetryEvent) {
  if (!allowed() || !analytics || !analyticsSdk || inAdmin()) return;
  analyticsSdk.setDefaultEventParameters(cleanPage());
  analyticsSdk.logEvent(analytics, event.name as string, { ...event.params, ...cleanPage(), locale: event.locale, app_version: event.version });
}
export function recordAdminError(params: TelemetryEvent["params"], locale: string, version: string) {
  if (!allowed() || !analytics || !analyticsSdk || !inAdmin()) return;
  analyticsSdk.logEvent(analytics, "exception", { ...params, ...cleanPage(), locale, app_version: version });
}
export function startOperation(operation: string): (() => void) | undefined {
  if (!allowed() || !perf || !performanceSdk) return;
  const currentEpoch = epoch;
  try {
    const trace = performanceSdk.trace(perf, `portfolio_${operation}`);
    trace.start();
    return () => {
      if (!allowed() || currentEpoch !== epoch) return;
      try { trace.stop(); } catch { /* No recursive diagnostics. */ }
    };
  } catch { return; }
}
