import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { measurementAllowed, publicContext, setTelemetryRoute, subscribeMeasurement, track } from "../lib/telemetry";

const sections = new Set(["hero", "projects", "about", "experience", "education", "contact", "ai", "challenge", "role", "process", "results", "gallery"]);
export function TelemetryNavigation() {
  const location = useLocation();
  useEffect(() => { setTelemetryRoute(location.pathname, location.key); }, [location.pathname, location.key]);
  return null;
}

export function PublicMeasurement({ ready }: { ready: boolean }) {
  const location = useLocation();
  const lastPath = useRef("");
  const seen = useRef(new Set<string>());
  useEffect(() => {
    if (lastPath.current !== location.pathname) { seen.current.clear(); lastPath.current = location.pathname; }
    let stop = () => {};
    function start() {
      stop();
      if (!ready || !measurementAllowed()) return;
      const once = (key: string, callback: () => void) => {
        if (seen.current.has(key)) return;
        seen.current.add(key); callback();
      };
      const observer = typeof IntersectionObserver === "undefined" ? undefined : new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && sections.has(entry.target.id)) once(`section:${entry.target.id}`, () => track("section_view", { section: entry.target.id }));
        }
      }, { threshold: 0.15 });
      document.querySelectorAll("main section[id], main article section[id]").forEach((node) => observer?.observe(node));
      const scroll = () => {
        const height = document.documentElement.scrollHeight - innerHeight;
        if (height <= 0) return;
        const progress = scrollY / height * 100;
        for (const percent of [25, 50, 75, 90]) if (progress >= percent) once(`scroll:${percent}`, () => track("scroll_depth", { percent }));
      };
      window.addEventListener("scroll", scroll, { passive: true });
      stop = () => { observer?.disconnect(); window.removeEventListener("scroll", scroll); };
    }
    start();
    const unsubscribe = subscribeMeasurement(start);
    return () => { stop(); unsubscribe(); };
  }, [location.pathname, ready]);
  return null;
}

let vitalsInstalled = false;
/** Document lifecycle metrics, not new LCP/INP samples per SPA navigation. */
export function installVitals() {
  if (vitalsInstalled) return;
  vitalsInstalled = true;
  const entryPath = location.pathname;
  const parts = entryPath.split("/").filter(Boolean);
  if (parts[1] === "admin") return;
  const context = { page: parts[1] === "projects" ? "project" : parts[1] === "privacy" ? "privacy" : parts.length <= 1 ? "home" : "not_found", locale: parts[0] === "en" ? "en" : "es" } as ReturnType<typeof publicContext>;
  let enabledForLifetime = measurementAllowed();
  subscribeMeasurement(() => { if (!measurementAllowed()) enabledForLifetime = false; });
  if (!enabledForLifetime) return;
  void import("web-vitals").then(({ onCLS, onFCP, onINP, onLCP, onTTFB }) => {
    const report = ({ name, value }: { name: string; value: number }) => {
      if (!enabledForLifetime || !measurementAllowed()) return;
      track("performance", { metric: name, value: Math.min(name === "CLS" ? 100 : 600000, Math.max(0, value)) }, context);
    };
    for (const register of [onCLS, onFCP, onINP, onLCP, onTTFB]) register(report);
  }).catch(() => {});
}
