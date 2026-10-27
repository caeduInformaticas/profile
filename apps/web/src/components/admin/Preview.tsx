import { useRef, useState } from "react";
import { Eye, ShieldCheck } from "lucide-react";
import {
  t,
  type Locale,
  type PortfolioContent,
  type Project,
} from "@portfolio/content";
import { HomeContent } from "../../pages/Home";
import { ProjectContent } from "../../pages/ProjectPage";
import { Dialog, words } from "../UI";
export function PrivatePreview({
  content,
  locale,
  onClose,
}: {
  content: PortfolioContent;
  locale: Locale;
  onClose: () => void;
}) {
  const [language, setLanguage] = useState<Locale>(locale),
    [project, setProject] = useState<Project | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const navigate = (next: Project | null) => {
    setProject(next);
    ref.current
      ?.closest(".dialog-body")
      ?.scrollTo({ top: 0, behavior: "instant" });
  };
  return (
    <Dialog
      title={words(locale, "Vista previa del borrador", "Draft preview")}
      wide
      onClose={onClose}
    >
      <div ref={ref} className="private-preview">
        <div className="preview-toolbar">
          <span>
            <ShieldCheck size={18} />
            {words(locale, "Vista previa privada", "Private preview")}
          </span>
          <div
            className="language-tabs"
            role="group"
            aria-label={words(
              locale,
              "Idioma de la vista previa",
              "Preview language",
            )}
          >
            {(["es", "en"] as const).map((lang) => (
              <button
                type="button"
                key={lang}
                aria-pressed={language === lang}
                onClick={() => setLanguage(lang)}
              >
                {lang === "es" ? "Español" : "English"}
              </button>
            ))}
          </div>
          <label className="preview-page-select">
            <span className="visually-hidden">
              {words(locale, "Página de la vista previa", "Preview page")}
            </span>
            <select
              value={project?.id || ""}
              onChange={(event) =>
                navigate(
                  content.projects.find(
                    (item) => item.id === event.target.value,
                  ) || null,
                )
              }
            >
              <option value="">{words(locale, "Portada", "Homepage")}</option>
              {content.projects.map((item) => (
                <option value={item.id} key={item.id}>
                  {t(item.title, language) || item.slug}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="preview-disclaimer">
          <Eye size={16} />
          {words(
            locale,
            "Estás revisando los proyectos y recursos que se incluirán al publicar.",
            "You are reviewing the projects and resources that will be included when publishing.",
          )}
        </p>
        {project ? (
          <ProjectContent
            content={content}
            project={project}
            locale={language}
            onBack={() => navigate(null)}
            onProject={navigate}
          />
        ) : (
          <HomeContent
            content={content}
            locale={language}
            onProject={navigate}
          />
        )}
      </div>
    </Dialog>
  );
}
