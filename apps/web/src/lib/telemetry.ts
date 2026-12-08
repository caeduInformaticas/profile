import { isTelemetryEvent, type EventName, type TelemetryEvent, type PageKind, type operations } from "@portfolio/telemetry";
import { createQueue } from "../../../../packages/telemetry/src/queue";
import { basicAllowed, optionalAllowed, subscribePreferences } from "./privacy";
import { configured } from "./firebaseSettings";

const env = import.meta.env;
export const localTelemetryTest = env.MODE === "telemetry-test" && ["localhost", "127.0.0.1"].includes(location.hostname);
const production = env.PROD && configured && env.VITE_USE_EMULATORS !== "true";
export const basicConfigured = (production || localTelemetryTest) && env.VITE_BASIC_TELEMETRY_ENABLED === "true";
export const optionalConfigured = production || localTelemetryTest;
const release = env.VITE_APP_VERSION || "1.0.0";
const version = /^[a-zA-Z0-9._-]{1,48}$/.test(release) ? release : "unknown";
let page: PageKind = "home";
let locale: "es" | "en" = "es";
let admin = false;
let lastNavigation = "";
let pendingGoogle: Promise<void> | undefined;
let google: typeof import("./telemetryGoogle") | undefined;
const listeners = new Set<() => void>();
export const subscribeMeasurement = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const measurementAllowed = () => !admin && ((basicConfigured && basicAllowed()) || (optionalConfigured && optionalAllowed()));
export const publicContext = () => ({ page, locale });
const browser = () => /Edg\//.test(navigator.userAgent) ? "edge" : /Firefox\//.test(navigator.userAgent) ? "firefox" : /Chrome\//.test(navigator.userAgent) ? "chrome" : /Safari\//.test(navigator.userAgent) ? "safari" : "other";
const device = () => /iPad|Tablet/i.test(navigator.userAgent) ? "tablet" : /Mobi|Android|iPhone/i.test(navigator.userAgent) ? "mobile" : "desktop";
const queue = createQueue((body, signal) => fetch("/api/telemetry", {
  method: "POST", body, headers: { "Content-Type": "application/json" },
  credentials: "omit", referrerPolicy: "no-referrer", keepalive: true, signal,
}));

function makeEvent(name: EventName, params: TelemetryEvent["params"], context = { page, locale }): TelemetryEvent | null {
  const event = { name, params, ...context, version, device: device(), browser: browser() };
  return isTelemetryEvent(event) ? event : null;
}
export function track(name: EventName, params: TelemetryEvent["params"] = {}, context?: { page: PageKind; locale: "es" | "en" }) {
  if (!measurementAllowed() || isAdminPath()) return;
  const event = makeEvent(name, params, context);
  if (!event) return;
  if (basicConfigured && basicAllowed()) queue.add(event);
  // No backlog is replayed after SDK initialization or consent changes.
  if (google && optionalAllowed()) google.record(event);
}
export const flushTelemetry = () => queue.flush(true);
function isAdminPath() { return /^\/(es|en)\/admin(?:\/|$)/.test(location.pathname); }
function notify() { listeners.forEach((listener) => listener()); }
function sync() {
  queue.setEnabled(basicConfigured && basicAllowed() && !admin);
  if (!optionalConfigured || !optionalAllowed()) google?.disable();
  else if (google) google.enable(admin);
  else if (!pendingGoogle) {
    pendingGoogle = import("./telemetryGoogle").then(async (module) => {
      if (!optionalAllowed()) return;
      google = module;
      await module.initialize(() => optionalAllowed() && optionalConfigured, () => admin);
      if (!optionalAllowed()) module.disable();
      else if (!admin) {
        const event = makeEvent("page_view", {});
        if (event) module.record(event);
      }
    }).catch(() => {}).finally(() => { pendingGoogle = undefined; });
  }
  notify();
}
let previouslyOptional = optionalAllowed();
let previouslyBasic = basicAllowed();
subscribePreferences(() => {
  const newlyAccepted = !previouslyOptional && optionalAllowed();
  const newlyBasic = !previouslyBasic && basicAllowed();
  previouslyOptional = optionalAllowed();
  previouslyBasic = basicAllowed();
  const existing = google;
  sync();
  if (newlyBasic && basicConfigured && !admin) {
    const event = makeEvent("page_view", {});
    if (event) queue.add(event);
  }
  if (newlyAccepted && existing && !admin) {
    const event = makeEvent("page_view", {});
    if (event) existing.record(event);
  }
});
export function setTelemetryRoute(pathname: string, key: string) {
  const parts = pathname.split("/").filter(Boolean);
  locale = parts[0] === "en" ? "en" : "es";
  const nextAdmin = parts[1] === "admin";
  const nextPage: PageKind = parts.length === 1 && ["es", "en"].includes(parts[0]) ? "home" : parts[1] === "projects" ? "project" : parts[1] === "privacy" ? "privacy" : "not_found";
  const changed = page !== nextPage || admin !== nextAdmin;
  admin = nextAdmin;
  page = nextPage;
  if (changed) google?.setArea(admin);
  queue.setEnabled(basicConfigured && basicAllowed() && !admin);
  sync();
  // pathname deliberately excludes search/hash; consecutive anchor changes aren't views.
  const navigation = pathname.replace(/\/+$/, "") || "/";
  if (lastNavigation === navigation || pathname === "/" || parts[1] === "experience") return;
  lastNavigation = navigation;
  void key;
  track("page_view");
}
export function markProjectViewed(id: string) {
  track("project_view", { project_id: id });
}

type Operation = typeof operations[number];
let errorWindow = 0;
const errors = new Set<string>();
export function reportError(reason: unknown, operation: Operation, fatal = false) {
  if (!measurementAllowed() && !(admin && optionalAllowed() && optionalConfigured)) return;
  const raw = reason && typeof reason === "object" && "code" in reason ? String(reason.code) : reason instanceof Error ? reason.message : "";
  const code = /permission-denied|unauthorized/.test(raw) ? "permission_denied" : /network|offline|unavailable/.test(raw) ? "network" : /quota/.test(raw) ? "quota" : /content\/invalid/.test(raw) ? "invalid_content" : /not-published/.test(raw) ? "not_published" : operation === "resource_load" ? "resource" : /auth\//.test(raw) ? "auth" : "unknown";
  const now = Date.now();
  if (now - errorWindow >= 60000) { errors.clear(); errorWindow = now; }
  const key = `${operation}:${code}:${page}`;
  if (errors.size >= 10 || errors.has(key)) return;
  errors.add(key);
  const params = { operation, code, fatal };
  if (admin || isAdminPath()) { if (optionalAllowed()) google?.recordAdminError(params, locale, version); }
  else track("exception", params);
}
export function startOperation(operation: "content_load" | "save" | "publish" | "upload") {
  const started = performance.now();
  const context = { page, locale };
  const captureBasic = measurementAllowed() && !admin;
  const stopGoogle = optionalAllowed() ? google?.startOperation(operation) : undefined;
  return () => {
    stopGoogle?.();
    if (operation === "content_load" && captureBasic && measurementAllowed()) track("performance", { metric: "content_load", value: Math.min(600000, Math.max(0, performance.now() - started)) }, context);
  };
}
let started = false;
export function initializeTelemetry() {
  if (started) return;
  started = true;
  admin = isAdminPath();
  setInterval(() => { if (basicAllowed() && !admin) void queue.flush(); }, 15000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") void queue.flush(true); });
  window.addEventListener("pagehide", () => { void queue.flush(true); });
  window.addEventListener("error", (event: Event) => {
    if (event instanceof ErrorEvent) reportError(event.error, "global", true);
    else if (event.target instanceof HTMLImageElement || event.target instanceof HTMLVideoElement) reportError(null, "resource_load");
  }, true);
  window.addEventListener("unhandledrejection", (event) => reportError(event.reason, "promise", true));
  sync();
}
