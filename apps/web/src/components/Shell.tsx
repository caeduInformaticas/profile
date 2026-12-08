import { PrivacyButton } from "./PrivacyControls";
import { track } from "../lib/telemetry";
import { ArrowUpRight, Globe, Menu, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { copy, t } from "@portfolio/content";
import { usePortfolio } from "../hooks/usePortfolio";
import { useActiveSection } from "../hooks/useNavigation";
import { safeUrl } from "../lib/youtube";
import { words } from "./UI";

export function Shell({ children }: { children: ReactNode }) {
  const { content, locale, hasContent } = usePortfolio();
  const c = copy[locale],
    base = `/${locale}`,
    location = useLocation();
  const home = location.pathname === base || location.pathname === `${base}/`;
  const active = useActiveSection(
    ["projects", "about", "experience", "contact"],
    home && hasContent,
  );
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null),
    menu = useRef<HTMLElement>(null);
  const otherLocale = locale === "es" ? "en" : "es";
  const localeTarget =
    location.pathname.replace(/^\/(es|en)/, `/${otherLocale}`) +
    location.search +
    location.hash;
  useEffect(() => {
    setOpen(false);
  }, [location.key]);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    menu.current?.querySelector<HTMLAnchorElement>("a")?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        menuButton.current?.focus();
      }
      if (event.key === "Tab") {
        const items = [
          menuButton.current,
          ...Array.from(
            menu.current?.querySelectorAll<HTMLElement>("a,button") || [],
          ),
        ].filter((el): el is HTMLElement => Boolean(el));
        const first = items[0],
          last = items.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    const onResize = () => {
      if (window.innerWidth >= 900) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = oldOverflow;
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      if (menu.current?.contains(document.activeElement))
        previous?.focus({ preventScroll: true });
    };
  }, [open]);
  const links = [
    { id: "projects", label: c.work },
    { id: "about", label: c.about },
    { id: "experience", label: c.journey },
  ];
  const social = [
    { label: "LinkedIn", url: content.profile.linkedin },
    { label: "GitHub", url: content.profile.github },
    { label: c.downloadCV, url: content.profile.resumeUrl },
  ].filter(
    (item) => item.url && !item.url.includes("tu-usuario") && safeUrl(item.url),
  );
  return (
    <div className="site-shell">
      <header className="site-header">
        <div className="container header-inner">
          <Link
            to={base}
            className="brand"
            aria-label={words(locale, "Ir al inicio", "Go to homepage")}
          >
            <span className="brand-mark">
              C<span>.</span>
            </span>
            <span className="brand-label">
              {words(locale, "PRODUCTO + TECNOLOGÍA", "PRODUCT + ENGINEERING")}
            </span>
          </Link>
          <nav className="desktop-nav" aria-label={c.menu}>
            {links.map((link) => (
              <Link
                key={link.id}
                to={`${base}/#${link.id}`}
                className={active === link.id ? "active" : ""}
                aria-current={active === link.id ? "location" : undefined}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="header-actions">
            <Link
              className="language-switch"
              onClick={() => track("language_change", { language: otherLocale })}
              to={localeTarget}
              lang={otherLocale}
              aria-label={words(
                locale,
                "Cambiar a inglés",
                "Switch to Spanish",
              )}
            >
              <Globe size={17} aria-hidden="true" />
              <span>{otherLocale === "en" ? "English" : "Español"}</span>
            </Link>
            <Link
              className="button button-lime header-contact"
              to={`${base}/#contact`}
              aria-current={active === "contact" ? "location" : undefined}
            >
              {c.contact}
              <ArrowUpRight size={17} />
            </Link>
            <button
              ref={menuButton}
              className="icon-button mobile-menu-toggle"
              aria-label={open ? c.close : c.menu}
              aria-expanded={open}
              aria-controls="mobile-navigation"
              onClick={() => setOpen((value) => !value)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      {open && (
        <>
          <div
            className="menu-backdrop"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <nav
            ref={menu}
            id="mobile-navigation"
            className="mobile-navigation"
            aria-label={words(locale, "Navegación móvil", "Mobile navigation")}
          >
            <span className="eyebrow">
              {words(locale, "EXPLORA EL PORTAFOLIO", "EXPLORE THE PORTFOLIO")}
            </span>
            {[...links, { id: "contact", label: c.contact }].map(
              (link, index) => (
                <Link
                  to={`${base}/#${link.id}`}
                  key={link.id}
                  onClick={() => setOpen(false)}
                  aria-current={active === link.id ? "location" : undefined}
                >
                  <span>
                    <small>0{index + 1}</small>
                    {link.label}
                  </span>
                  <ArrowUpRight size={22} />
                </Link>
              ),
            )}
            <Link className="mobile-language" to={localeTarget} onClick={() => track("language_change", { language: otherLocale })}>
              <Globe size={18} />
              {otherLocale === "en" ? "View in English" : "Ver en español"}
            </Link>
          </nav>
        </>
      )}
      <main id="main-content">{children}</main>
      <footer className="footer">
        <div className="container">
          <div className="footer-top">
            <div>
              <Link to={base} className="footer-name">
                {hasContent
                  ? content.profile.name
                  : words(
                      locale,
                      "Portafolio profesional",
                      "Professional portfolio",
                    )}
              </Link>
              {hasContent && <p>{t(content.profile.headline, locale)}</p>}
            </div>
            <div className="footer-links">
              {hasContent &&
                social.map((item) => (
                  <a
                    key={item.label}
                    href={safeUrl(item.url)!}
                    onClick={() => item.label === "LinkedIn" || item.label === "GitHub" ? track("contact_click", { channel: item.label.toLowerCase() }) : track("resume_click")}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {item.label}
                    <ArrowUpRight size={16} />
                  </a>
                ))}
            </div>
          </div>
          <div className="footer-bottom">
            <PrivacyButton locale={locale} />
            <Link to={`/${locale}/privacy`}>{words(locale, "Privacidad", "Privacy")}</Link>
            <span>
              © {new Date().getFullYear()} ·{" "}
              {words(
                locale,
                "Producto, tecnología y criterio.",
                "Product, engineering and purpose.",
              )}
            </span>
            
          </div>
        </div>
      </footer>
    </div>
  );
}
