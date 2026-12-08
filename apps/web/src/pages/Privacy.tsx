import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { privacyCopy } from "../../../../packages/content/src/privacy";
import { PrivacyButton } from "../components/PrivacyControls";

export default function Privacy() {
  const { locale: param } = useParams();
  const locale = param === "en" ? "en" : "es";
  const content = privacyCopy[locale];
  useEffect(() => {
    document.title = content.title;
    document.documentElement.lang = locale;
    document.querySelector('link[rel="canonical"]')?.setAttribute("href", `${location.origin}/${locale}/privacy`);
    document.getElementById("portfolio-json-ld")?.remove();
  }, [locale, content]);
  return <main id="main-content" className="container privacy-page">
    <nav><Link to={`/${locale}`}>{locale === "es" ? "Volver al portafolio" : "Back to portfolio"}</Link><Link to={`/${locale === "es" ? "en" : "es"}/privacy`}>{locale === "es" ? "English" : "Español"}</Link></nav>
    <h1>{content.title}</h1><p>{content.intro}</p><PrivacyButton locale={locale} />
    {content.sections.map(([title, body]) => <section key={title}><h2>{title}</h2><p>{body}</p></section>)}
  </main>;
}
