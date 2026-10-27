import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import type { Locale } from "@portfolio/content";
import { words } from "../components/UI";
export function NotFound({ locale }: { locale: Locale }) {
  return (
    <section className="container status-page">
      <span className="eyebrow">404</span>
      <h1>
        {words(
          locale,
          "Este camino no lleva a un proyecto.",
          "This path doesn’t lead to a project.",
        )}
      </h1>
      <p>
        {words(
          locale,
          "La página puede haber cambiado de dirección. Encuentra los proyectos y la trayectoria desde el inicio.",
          "The page may have moved. Explore projects and experience from the homepage.",
        )}
      </p>
      <Link className="button button-primary" to={`/${locale}`}>
        {words(locale, "Volver al portafolio", "Back to portfolio")}
        <ArrowRight size={18} />
      </Link>
    </section>
  );
}
