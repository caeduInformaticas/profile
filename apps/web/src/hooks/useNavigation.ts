import { useEffect, useState } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

export function useActiveSection(ids: string[], enabled = true) {
  const [active, setActive] = useState("");
  const key = ids.join("|");
  useEffect(() => {
    if (!enabled) {
      setActive("");
      return;
    }
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const elements = key
          .split("|")
          .map((id) => document.getElementById(id))
          .filter((el): el is HTMLElement => Boolean(el));
        const current = elements
          .filter((el) => el.getBoundingClientRect().top <= 180)
          .at(-1);
        setActive(current?.id || "");
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [key, enabled]);
  return active;
}

const positions = new Map<string, number>();
export function NavigationEffects({ ready }: { ready: boolean }) {
  const location = useLocation();
  const navigationType = useNavigationType();
  useEffect(() => {
    const original = history.scrollRestoration;
    history.scrollRestoration = "manual";
    return () => {
      history.scrollRestoration = original;
    };
  }, []);
  useEffect(() => {
    if (!ready) return;
    const frame = requestAnimationFrame(() => {
      let target: HTMLElement | null = null;
      try {
        target = location.hash
          ? document.getElementById(decodeURIComponent(location.hash.slice(1)))
          : null;
      } catch {
        /* Ignore malformed anchors. */
      }
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      if (navigationType === "POP" && positions.has(location.key))
        window.scrollTo({
          top: positions.get(location.key)!,
          behavior: "instant",
        });
      else if (target)
        target.scrollIntoView({ behavior: reduced ? "instant" : "smooth" });
      else window.scrollTo({ top: 0, behavior: "instant" });
      const focusTarget =
        target || document.querySelector<HTMLElement>("main h1, main h2");
      focusTarget?.setAttribute("tabindex", "-1");
      focusTarget?.focus({ preventScroll: true });
    });
    return () => {
      cancelAnimationFrame(frame);
      positions.set(location.key, window.scrollY);
      if (positions.size > 80) positions.delete(positions.keys().next().value!);
    };
  }, [location.key, location.hash, navigationType, ready]);
  return null;
}

export function useReveal(dependency: unknown) {
  useEffect(() => {
    if (
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.setAttribute("data-motion", "visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 },
    );
    document
      .querySelectorAll<HTMLElement>("[data-reveal]")
      .forEach((element) => {
        if (element.getBoundingClientRect().top > window.innerHeight)
          element.dataset.motion = "pending";
        observer.observe(element);
      });
    return () => {
      observer.disconnect();
      document
        .querySelectorAll('[data-motion="pending"]')
        .forEach((element) => element.removeAttribute("data-motion"));
    };
  }, [dependency]);
}
